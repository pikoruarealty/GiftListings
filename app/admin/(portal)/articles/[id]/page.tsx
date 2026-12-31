import { notFound } from 'next/navigation';
import { ArticleEditor } from '@/components/admin/article-editor';
import { Page } from '@/components/admin/page';
import { articleForEdit } from '@/data/admin/articles';
import { requireAdmin } from '@/data/auth/session';

export const metadata = { title: 'Edit article' };

export default async function ArticleAdminPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const article = await articleForEdit((await params).id);
  if (!article) notFound();
  return (
    <Page
      title={article.title}
      back={{ href: '/admin/articles', label: 'Articles' }}
      status={{ live: article.live, label: article.live ? 'On the site' : 'Draft' }}
    >
      {/* Remounted when saved text changes, so the boxes show what is stored. */}
      <ArticleEditor key={`${article.id}:${article.image?.url ?? ''}`} article={article} />
    </Page>
  );
}
