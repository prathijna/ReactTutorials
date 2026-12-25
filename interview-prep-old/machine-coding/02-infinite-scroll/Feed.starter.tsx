// Intentional TODO starter; build a Load more slice before adding the observer.
import { useState } from 'react';
import type { Post } from './Feed.helpers';

export default function Feed() {
  const [posts] = useState<Post[]>([]);
  // TODO: Add cursor, status, and a synchronous in-flight guard.
  // TODO: Use fetchPosts; Retry must explicitly load the failed cursor.
  // TODO: Add observer, request cleanup, and end-of-feed handling.
  return (
    <main>
      <h1>Feed</h1>
      {posts.map(post => <article key={post.id}><h2>{post.title}</h2><p>{post.body}</p></article>)}
      <button type="button" disabled>Load more (TODO)</button>
      {/* TODO: Keep the keyboard button when adding an aria-hidden sentinel. */}
    </main>
  );
}
