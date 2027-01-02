/**
 * The admin's file forms post here instead of calling a server action, which cannot report how much
 * of a file has gone. It runs the same actions, with the same checks.
 */
import {
  createProjectAction,
  importAction,
  uploadAction,
  type ActionState,
} from '@/data/admin/actions';
import { saveAdAction } from '@/data/admin/ad-actions';
import { uploadArticlePhotoAction } from '@/data/admin/article-actions';
import { currentAdmin } from '@/data/auth/session';
import { MAX_UPLOAD_BYTES } from '@/lib/upload-limit';

// A brochure is read after it is saved, and GujRERA is slow.
export const maxDuration = 120;

/** Room for the form's other fields beside the file. */
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + 1024 * 1024;

const answer = (state: ActionState, status = 200) => Response.json(state, { status });

export async function POST(request: Request) {
  // Another site cannot send this header without asking first, and nothing here says yes.
  if (request.headers.get('x-admin-upload') !== '1') return answer({ error: 'Not allowed.' }, 403);
  const admin = await currentAdmin();
  if (!admin?.twoFactorEnabled) {
    return answer({ error: 'You are signed out. Sign in again, then upload.' }, 401);
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) {
    return answer({ error: 'The file is over 25 MB.' }, 413);
  }

  const { searchParams } = new URL(request.url);
  const form = await request.formData();
  const before: ActionState = { error: null };
  switch (searchParams.get('what')) {
    case 'file':
      return answer(await uploadAction(searchParams.get('project') ?? '', before, form));
    case 'project':
      return answer(await createProjectAction(before, form));
    case 'article-photo':
      return answer(
        await uploadArticlePhotoAction(searchParams.get('article') ?? '', before, form),
      );
    case 'ad':
      return answer(await saveAdAction(searchParams.get('ad') ?? '', before, form));
    case 'rera':
      return answer(await importAction(before, form));
    default:
      return answer({ error: 'Not allowed.' }, 404);
  }
}
