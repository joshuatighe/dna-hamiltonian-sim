const paths = {
  arrow: "M4 12h16m-7-7 7 7-7 7",
  chevron: "m6 9 6 6 6-6",
  expand: "M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6",
  close: "m6 6 12 12M6 18 18 6",
  refresh: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  graph:
    "M3 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9 6.5l6 1M7 9l2 6m3 1 4-5.5",
  book: "M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
  pause: "M8 5v14M16 5v14",
  play: "M6 4v16l13-8Z",
  copy: "M9 9h11v12H9zM15 5V3H4v12h1",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5m0-9v.25",
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "pause" ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
