import { useState } from "react";
import { downloadFile, type ApiError } from "../lib/api";
import { Button } from "./Button";
import { useToast } from "./Toast";

// Downloads one of the server's files.
export const ExportButton = ({
  path,
  params,
  children,
  small,
}: {
  path: string;
  params?: Parameters<typeof downloadFile>[1];
  children: string;
  small?: boolean;
}) => {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      await downloadFile(path, params);
    } catch (error) {
      toast((error as ApiError).message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button
      icon="download"
      small={small}
      busy={busy}
      onClick={() => void download()}
    >
      {children}
    </Button>
  );
};
