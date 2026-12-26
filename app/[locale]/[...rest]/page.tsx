import { notFound } from 'next/navigation';

/** An unknown address answers 404 in the visitor's language. */
export default function Unknown() {
  notFound();
}
