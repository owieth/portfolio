import { A, P, Section, Shot as ProseShot } from '@/components/projects/Prose';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Project } from '@/data/projects';
import type { ComponentProps, ReactNode } from 'react';

/**
 * The element map handed to MDXRemote for the case studies.
 *
 * Every className here is the one the hand-written JSX carried before the prose
 * moved into `src/content/projects`. Tables are built from `ui/table`, like the
 * ones on /stats.
 */

/** Every link in a case study is an outbound citation, so they all get `A`. */
const Anchor = ({ href, children }: ComponentProps<'a'>) =>
  href ? <A href={href}>{children}</A> : <>{children}</>;

const Strong = ({ children }: { children?: ReactNode }) => (
  <strong className="text-foreground font-medium">{children}</strong>
);

const Ul = ({ children }: { children?: ReactNode }) => (
  <ul className="text-muted marker:text-foreground/30 flex list-disc flex-col gap-2 pl-5 text-pretty">
    {children}
  </ul>
);

const MdxTable = ({ children }: { children?: ReactNode }) => (
  <Table className="min-w-md">{children}</Table>
);

/**
 * Screenshots are addressed by their index in `project.screenshots` so the MDX
 * never has to reach for the project record itself.
 *
 * The index arrives as a string because next-mdx-remote strips every JavaScript
 * expression from the source by default — `n={0}` would be dropped, `n="0"`
 * survives. Keeping that default on means the content files stay pure prose.
 */
const shotAt = (project: Project, n: string) => {
  const shot = project.screenshots[Number(n)];
  if (!shot) throw new Error(`${project.slug}: no screenshot at index ${n}`);
  return shot;
};

export const mdxComponents = (project: Project) => ({
  p: P,
  a: Anchor,
  strong: Strong,
  ul: Ul,
  table: MdxTable,
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: TableHead,
  td: TableCell,
  Section,
  Shot: ({ n }: { n: string }) => <ProseShot shot={shotAt(project, n)} />,
  /**
   * The popover is ~400pt wide, so it is capped near its captured width. The
   * dashboard-window shots are already about the column width and use Shot
   * directly.
   */
  Popover: ({ n }: { n: string }) => (
    <div className="mx-auto w-full max-w-md">
      <ProseShot shot={shotAt(project, n)} />
    </div>
  ),
});
