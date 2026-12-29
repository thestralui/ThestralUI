import type { CLIResolvedOptions } from '@thestralui/compiler/config';
export interface GeneratePromptOptions extends CLIResolvedOptions {
    output?: string;
    styleValueSyntax?: 'string' | 'object' | 'both';
}
export declare function generatePrompt(options: GeneratePromptOptions): Promise<void>;
//# sourceMappingURL=generate-prompt.d.ts.map