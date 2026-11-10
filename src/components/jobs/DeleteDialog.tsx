import { useJobStore } from "@/lib/use-job-store";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { type Application } from "@/lib/jobs";
import { toast } from "sonner";

export function DeleteDialog({ app, onClose, onDeleted }: { app: Application | null; onClose: () => void; onDeleted?: () => void }) {
  const jobStore = useJobStore();
  return (
    <AlertDialog open={!!app} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this application?</AlertDialogTitle>
          <AlertDialogDescription>
            {app && <>The application for <b>{app.title}</b> at <b>{app.company}</b>, including its notes, will be removed permanently.</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={async () => {
              if (!app) return;
              if (!await jobStore.remove(app.id)) return;
              toast.success("Application deleted");
              onClose();
              onDeleted?.();
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
