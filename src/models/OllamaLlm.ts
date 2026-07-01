import { BaseLlm, LlmRequest, LlmResponse } from '@google/adk';

export class OllamaLlm extends BaseLlm {
  static readonly supportedModels: Array<string | RegExp> = [
    'deepseek-v4-flash',
    /^deepseek-.*$/,
    /^ollama-.*$/,
  ];

  constructor(params: { model: string }) {
    super({ model: params.model });
  }

  async *generateContentAsync(
    llmRequest: LlmRequest,
    stream?: boolean,
    abortSignal?: AbortSignal
  ): AsyncGenerator<LlmResponse, void> {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1';
    const apiKey = process.env.OLLAMA_API_KEY || '';
    
    // Map Gemini formatted contents to OpenAI messages
    const messages: any[] = [];

    // System instruction mapping
    const systemInst = llmRequest.config?.systemInstruction as any;
    let systemText = '';
    if (systemInst) {
      if (typeof systemInst === 'string') {
        systemText = systemInst;
      } else if (systemInst.parts && Array.isArray(systemInst.parts)) {
        systemText = systemInst.parts.map((p: any) => p.text).join('\n');
      } else if (Array.isArray(systemInst)) {
        systemText = systemInst.map((p: any) => p.text).join('\n');
      }
    }
    if (systemText) {
      messages.push({ role: 'system', content: systemText });
    }

    // Conversation history mapping
    for (const c of llmRequest.contents || []) {
      const role = c.role === 'model' ? 'assistant' : c.role || 'user';
      const contentParts: string[] = [];
      const toolCalls: any[] = [];
      
      for (const part of c.parts || []) {
        if (part.text) {
          contentParts.push(part.text);
        }
        if (part.functionCall) {
          toolCalls.push({
            id: part.functionCall.id || `call_${Math.random().toString(36).substring(2, 9)}`,
            type: 'function',
            function: {
              name: part.functionCall.name,
              arguments: JSON.stringify(part.functionCall.args),
            }
          });
        }
        if (part.functionResponse) {
          messages.push({
            role: 'tool',
            tool_call_id: part.functionResponse.id,
            name: part.functionResponse.name,
            content: JSON.stringify(part.functionResponse.response),
          });
        }
      }

      if (contentParts.length > 0 || toolCalls.length > 0) {
        const msg: any = { role };
        if (contentParts.length > 0) {
          msg.content = contentParts.join('\n');
        }
        if (toolCalls.length > 0) {
          msg.tool_calls = toolCalls;
        }
        messages.push(msg);
      }
    }

    // Map tools
    const openAiTools: any[] = [];
    if (llmRequest.config?.tools) {
      for (const tool of llmRequest.config.tools as any[]) {
        if (tool.functionDeclarations) {
          for (const decl of tool.functionDeclarations) {
            openAiTools.push({
              type: 'function',
              function: {
                name: decl.name,
                description: decl.description,
                parameters: decl.parameters,
              }
            });
          }
        }
      }
    }

    console.log(`\n\x1b[90m[OllamaLlm] Sending ChatCompletion request to: ${baseUrl}/chat/completions (Model: ${this.model})\x1b[0m`);
    
    // Call the OpenAI-compatible chat completion endpoint
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        ...(openAiTools.length > 0 ? { tools: openAiTools } : {}),
      }),
      signal: abortSignal,
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`\x1b[31m[OllamaLlm] Error response: ${response.status} - ${errText}\x1b[0m`);
      throw new Error(`Ollama API error (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as any;
    console.log(`\x1b[90m[OllamaLlm] Response received. Choice: ${JSON.stringify(data.choices?.[0]?.message).substring(0, 500)}\x1b[0m`);
    
    const choice = data.choices?.[0];
    if (!choice) {
      throw new Error('Ollama API returned empty choices');
    }

    const message = choice.message;
    const parts: any[] = [];
    
    if (message.content) {
      parts.push({ text: message.content });
    }
    
    if (message.tool_calls) {
      for (const tc of message.tool_calls) {
        parts.push({
          functionCall: {
            id: tc.id,
            name: tc.function.name,
            args: JSON.parse(tc.function.arguments || '{}'),
          }
        });
      }
    }

    const responseEvent: LlmResponse = {
      content: {
        role: 'model',
        parts,
      },
      finishReason: (choice.finish_reason === 'stop' || choice.finish_reason === 'tool_calls' ? 'STOP' : 'OTHER') as any,
    };

    yield responseEvent;
  }

  async connect(llmRequest: any): Promise<any> {
    throw new Error('Live connection not supported by Ollama');
  }
}
