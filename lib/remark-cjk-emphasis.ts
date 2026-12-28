interface UnifiedProcessorLike {
  parser?: (doc: string) => unknown;
}

const isPunctuation = (char?: string): boolean =>
  !!char && /[\p{P}\p{S}]/u.test(char);
const isWhitespace = (char?: string): boolean => !!char && /\s/u.test(char);

/**
 * CommonMark 的强调定界规则把「」、（）等中文标点视为标点：
 * 当 `**` 紧邻中文标点且外侧是汉字时，左右 flanking 条件可能不成立，
 * 导致 `称为**「加粗」**` 或 `**「加粗」**描述` 被当作字面星号，
 * 甚至与下一处 `**` 错误配对。这里在解析前按 flanking 规则补齐空格，
 * 让中文语境下的加粗与普通 Markdown 一致。
 */
export function normalizeBoldFlanking(doc: string): string {
  return doc.replace(
    /(^|[^\s*])?(\*\*)([^*\n]+?)(\*\*)([^\s*]?)/gu,
    (match, before: string | undefined, open: string, content: string, close: string, after: string | undefined) => {
      const first = content[0];
      const last = content[content.length - 1];

      const leftFlanking =
        !isWhitespace(first) &&
        (!isPunctuation(first) || !before || isWhitespace(before) || isPunctuation(before));
      const rightFlanking =
        !isWhitespace(last) &&
        (!isPunctuation(last) || !after || isWhitespace(after) || isPunctuation(after));

      return (
        (leftFlanking ? before ?? '' : `${before ?? ''} `) +
        open +
        content +
        close +
        (rightFlanking ? after ?? '' : ` ${after ?? ''}`)
      );
    },
  );
}

export function remarkCjkEmphasis(this: any) {
  const processor = this as UnifiedProcessorLike;
  const parse = processor.parser;
  if (!parse) return;

  processor.parser = (doc: string) => parse(normalizeBoldFlanking(doc));
}
