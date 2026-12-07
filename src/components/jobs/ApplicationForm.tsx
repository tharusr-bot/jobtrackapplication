import { useJobStore } from "@/lib/use-job-store";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUSES, todayISO, type Application, type ApplicationInput, type Status } from "@/lib/jobs";
import { toast } from "sonner";

type FormState = Omit<ApplicationInput, "interview" | "followUpDone">;

const blank = (): FormState => ({
  company: "",
  title: "",
  location: "",
  applicationDate: todayISO(),
  deadline: "",
  jobUrl: "",
  status: "Applied",
  followUpDate: "",
  interviewDate: "",
  cvUrl: "",
  coverLetterUrl: "",
  notes: "",
});

const isUrl = (v: string) => !v || /^https?:\/\/\S+\.\S+/i.test(v);

export function ApplicationForm({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: Application | null;
}) {
  const jobStore = useJobStore();
  const [form, setForm] = useState<FormState>(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      const { id: _i, createdAt: _c, interview: _iv, followUpDone: _f, ...rest } = editing;
      setForm(rest);
    } else setForm(blank());
  }, [open, editing]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Partial<Record<keyof FormState, string>> = {};
    if (!form.company.trim()) err.company = "Please enter the company name.";
    if (!form.title.trim()) err.title = "Please enter the job title.";
    if (!form.applicationDate) err.applicationDate = "Please choose the application date.";
    (["jobUrl", "cvUrl", "coverLetterUrl"] as const).forEach((k) => {
      if (!isUrl(form[k].trim())) err[k] = "Enter a full link starting with http:// or https://";
    });
    setErrors(err);
    if (Object.keys(err).length) return;
    const clean = { ...form, company: form.company.trim(), title: form.title.trim() };
    if (editing) {
      const patch: Partial<Application> = { ...clean };
      if (clean.followUpDate !== editing.followUpDate) patch.followUpDone = false;
      if (!await jobStore.update(editing.id, patch)) return;
      toast.success("Application updated");
    } else {
      if (!await jobStore.add(clean)) return;
      toast.success(`Saved application to ${clean.company}`);
    }
    onOpenChange(false);
  };

  const field = (k: keyof FormState, label: string, props: React.ComponentProps<typeof Input> = {}, required = false) => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <Input id={k} value={form[k] as string} onChange={(e) => set(k, e.target.value as never)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="text-xs font-medium text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit application" : "Add application"}</DialogTitle>
          <DialogDescription>Fields marked * are required.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("company", "Company name", { placeholder: "e.g. Supercell" }, true)}
            {field("title", "Job title", { placeholder: "e.g. Data Analyst" }, true)}
            {field("location", "Job location", { placeholder: "e.g. London, UK · Toronto, Canada · Remote" })}
            <div className="space-y-1.5">
              <Label>Application status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v as Status)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {field("applicationDate", "Application date", { type: "date" }, true)}
            {field("deadline", "Application deadline", { type: "date" })}
            {field("followUpDate", "Follow-up date", { type: "date" })}
            {field("interviewDate", "Interview / assessment date", { type: "date" })}
          </div>
          <div className="grid gap-4">
            {field("jobUrl", "Job advertisement URL", { type: "url", placeholder: "https://…" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("cvUrl", "CV document link", { type: "url", placeholder: "https://…" })}
              {field("coverLetterUrl", "Cover letter link", { type: "url", placeholder: "https://…" })}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Additional notes</Label>
              <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save Application</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
