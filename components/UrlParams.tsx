'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

type Params = ReturnType<typeof useSearchParams>;

function Reader({ onChange }: { onChange: (p: Params) => void }) {
  const params = useSearchParams();
  useEffect(() => onChange(params), [params, onChange]);
  return null;
}

const NONE = new URLSearchParams() as unknown as Params;

/**
 * Query string without giving up server HTML. Calling useSearchParams in a page
 * component makes Next send that whole page empty, so search engines, AI
 * crawlers and slow phones see nothing until JavaScript runs. Render `reader`
 * anywhere in the page; `params` starts empty and updates on every navigation.
 */
export function useUrlParams() {
  const [params, setParams] = useState<Params>(NONE);
  const reader = <Suspense fallback={null}><Reader onChange={setParams} /></Suspense>;
  return [params, reader] as const;
}
