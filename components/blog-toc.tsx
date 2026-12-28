'use client';

import { TOCProvider } from 'fumadocs-ui/components/toc';
import { TOCItem, TOCItems } from 'fumadocs-ui/components/toc/default';
import type { TOCItemType } from 'fumadocs-core/toc';

export function BlogTOC({ toc }: { toc: TOCItemType[] }) {
  return (
    <TOCProvider toc={toc} single>
      <div className="sticky top-24">
        <p className="mb-3 text-xs font-semibold tracking-wider text-fd-muted-foreground">
          本页目录
        </p>
        <TOCItems>
          {toc.map((item) => (
            <TOCItem key={item.url} item={item} />
          ))}
        </TOCItems>
      </div>
    </TOCProvider>
  );
}
