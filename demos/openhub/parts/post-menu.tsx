// The project's post menu (components/posts/post-menu.tsx) with the entries this demo can carry out.
import * as Menu from "./menu";
import { DotsHorizontalIcon, Pencil1Icon, SpeakerOffIcon, TrashIcon } from "./radix-icons";
import { useMutation, api as all } from "./convex";
import { useRouter } from "./next-navigation";
import { AnsweredIcon } from "../project/components/ui/action-icons";
import { MENU_CONTENT, MENU_ITEM, MENU_TRIGGER } from "../project/components/ui/menu";
import { cn } from "../project/lib/utils";

const api = all as unknown as Record<string, Record<string, { name: string }>>;
type Props = { post: { _id: string; viewerIsAuthor: boolean; author: { _id: string; login: string } | null; replyToId: string | null; replyCount: number }; detail: boolean; answerFor: { questionId: string; accepted: boolean } | null; onEdit: () => void; openedAt: number | null };
export default function PostMenu({ post, detail, answerFor, onEdit, openedAt }: Props) {
  const router = useRouter(); const remove = useMutation(api.posts!.remove!); const mute = useMutation(api.social!.muteUser!); const accept = useMutation(api.posts!.acceptAnswer!);
  return (
    <Menu.Root defaultOpen={openedAt !== null}>
      <Menu.Trigger className={MENU_TRIGGER} aria-label="Post options"><DotsHorizontalIcon /></Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className={MENU_CONTENT}>
          {answerFor && !post.viewerIsAuthor && <Menu.Item onSelect={() => void accept({ postId: answerFor.questionId, replyId: answerFor.accepted ? null : post._id })} className={MENU_ITEM}><AnsweredIcon className="size-[15px]" /> {answerFor.accepted ? "Undo accept" : "Accept answer"}</Menu.Item>}
          {post.viewerIsAuthor && <Menu.Item onSelect={onEdit} className={MENU_ITEM}><Pencil1Icon /> Edit post</Menu.Item>}
          {post.viewerIsAuthor && <Menu.Item onSelect={async () => { await remove({ postId: post._id }); if (detail) router.push(post.replyToId ? `/posts/${post.replyToId}` : "/"); }} className={cn(MENU_ITEM, "text-danger")}><TrashIcon /> Delete post</Menu.Item>}
          {!post.viewerIsAuthor && post.author && <Menu.Item onSelect={() => void mute({ userId: post.author!._id, muted: true })} className={MENU_ITEM}><SpeakerOffIcon /> Mute @{post.author.login}</Menu.Item>}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
