import type { ReactNode } from "react";
import { useNavigate } from "react-router";

export type Column<Row> = {
  title?: ReactNode;
  // As in the grid's own words: "140px", "1.4fr".
  width: string;
  cell: (row: Row) => ReactNode;
};

const STOP = "a, button, input, label, select, dialog";

// A table on computers, and a list of cards on phones.
export const Table = <Row,>({
  rows,
  id,
  columns,
  card,
  href,
  empty,
  minWidth = 860,
}: {
  rows: Row[];
  id: (row: Row) => string;
  columns: Column<Row>[];
  card: (row: Row) => ReactNode;
  href?: (row: Row) => string | undefined;
  empty: ReactNode;
  minWidth?: number;
}) => {
  const navigate = useNavigate();
  if (!rows.length) {
    return (
      <div className="rounded-lg border border-line bg-white">{empty}</div>
    );
  }
  const template = {
    gridTemplateColumns: columns.map(({ width }) => width).join(" "),
  };
  const open = (row: Row) => {
    const to = href?.(row);
    return to
      ? {
          onClick: (event: React.MouseEvent) => {
            // Buttons and links inside the row do their own work.
            if (!(event.target as Element).closest(STOP)) void navigate(to);
          },
        }
      : {};
  };
  const pointer = (row: Row) =>
    href?.(row) ? "cursor-pointer hover:bg-subtle" : "";
  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-line bg-white max-lg:hidden">
        <div role="table" style={{ minWidth }}>
          <div
            role="row"
            style={template}
            className="grid gap-4 border-b border-line bg-subtle px-5 py-3 font-medium text-muted"
          >
            {columns.map((column, index) => (
              <div role="columnheader" key={index}>
                {column.title}
              </div>
            ))}
          </div>
          {rows.map((row) => (
            <div
              role="row"
              key={id(row)}
              style={template}
              className={`grid items-center gap-4 border-b border-line px-5 py-3 last:border-b-0 ${pointer(row)}`}
              {...open(row)}
            >
              {columns.map((column, index) => (
                <div role="cell" key={index} className="min-w-0 break-words">
                  {column.cell(row)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 lg:hidden">
        {rows.map((row) => (
          <div
            key={id(row)}
            className={`flex flex-col gap-2 rounded-lg border border-line bg-white p-4 ${pointer(row)}`}
            {...open(row)}
          >
            {card(row)}
          </div>
        ))}
      </div>
    </>
  );
};

// The usual card: a name and its status, a line, then two facts.
export const CardLines = ({
  title,
  badge,
  line,
  start,
  end,
  foot,
}: {
  title: ReactNode;
  badge?: ReactNode;
  line?: ReactNode;
  start?: ReactNode;
  end?: ReactNode;
  foot?: ReactNode;
}) => (
  <>
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0 font-semibold">{title}</span>
      {badge}
    </div>
    {line && <div className="text-muted">{line}</div>}
    {(start || end) && (
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted">{start}</span>
        <span className="font-medium">{end}</span>
      </div>
    )}
    {foot && <div className="text-caption text-muted">{foot}</div>}
  </>
);
