import { useEffect, useRef, useState, type ReactNode } from 'react';

type Props<T> = {
  title: string;
  description: string;
  load: () => Promise<T[]>;
  emptyText: string;
  renderItem: (item: T, index: number) => ReactNode;
};

export function CapabilityCard<T>({ title, description, load, emptyText, renderItem }: Props<T>) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let active = true;
    setItems(null);
    setError(null);

    loadRef.current()
      .then((loadedItems) => {
        if (active) setItems(loadedItems);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load data');
      });

    return () => { active = false; };
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">{title}</h2>
    <p>{description}</p>
    {error && <p role="alert">Unable to load data: {error}</p>}
    {!error && items === null && <p role="status">Loading {title.toLowerCase()}...</p>}
    {!error && items !== null && items.length === 0 && <p>{emptyText}</p>}
    {!error && items !== null && items.length > 0 && (
      <ul className="list-unstyled mb-0">
        {items.map((item, index) => <li className="border-bottom py-2" key={index}>{renderItem(item, index)}</li>)}
      </ul>
    )}
  </div></section>;
}
