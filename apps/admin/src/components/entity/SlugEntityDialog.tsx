import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { SLUG_PATTERN, slugify } from "@/lib/slug";

export interface SlugEntity {
  id: string;
  name: string;
  slug: string;
}

export interface SlugFormValues {
  name: string;
  slug: string;
}

interface SlugEntityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entity: SlugEntity | null;
  entityNoun: string;
  description?: string;
  nameMaxLength: number;
  slugMaxLength: number;
  isPending: boolean;
  onCreate: (input: SlugFormValues) => Promise<void>;
  onUpdate: (id: string, patch: Partial<SlugFormValues>) => Promise<void>;
}

function buildSchema(nameMax: number, slugMax: number) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(nameMax, `Max ${nameMax} characters`),
    slug: z
      .string()
      .min(1, "Slug is required")
      .max(slugMax, `Max ${slugMax} characters`)
      .regex(SLUG_PATTERN, "Must be lowercase kebab-case (a-z, 0-9, hyphens)"),
  });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function SlugEntityDialog({
  open,
  onOpenChange,
  entity,
  entityNoun,
  description,
  nameMaxLength,
  slugMaxLength,
  isPending,
  onCreate,
  onUpdate,
}: SlugEntityDialogProps) {
  const isEdit = entity !== null;

  const form = useForm<SlugFormValues>({
    resolver: zodResolver(buildSchema(nameMaxLength, slugMaxLength)),
    defaultValues: { name: "", slug: "" },
  });

  const [slugUnlocked, setSlugUnlocked] = useState(false);
  const [slugManual, setSlugManual] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (entity) {
      form.reset({ name: entity.name, slug: entity.slug });
      setSlugUnlocked(true);
      setSlugManual(true);
    } else {
      form.reset({ name: "", slug: "" });
      setSlugUnlocked(false);
      setSlugManual(false);
    }
  }, [open, entity, form]);

  const nameValue = form.watch("name");
  useEffect(() => {
    if (slugManual) return;
    form.setValue("slug", slugify(nameValue ?? ""), { shouldValidate: false });
  }, [nameValue, slugManual, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (isEdit && entity) {
        const patch: Partial<SlugFormValues> = {};
        if (values.name !== entity.name) patch.name = values.name;
        if (values.slug !== entity.slug) patch.slug = values.slug;
        if (Object.keys(patch).length === 0) {
          onOpenChange(false);
          return;
        }
        await onUpdate(entity.id, patch);
        toast.success(`${capitalize(entityNoun)} updated`);
      } else {
        await onCreate(values);
        toast.success(`${capitalize(entityNoun)} created`);
      }
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        form.setError("slug", { message: err.message || "Slug already in use" });
        return;
      }
      if (err instanceof ApiError && err.status === 400) {
        toast.error(err.message);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${entityNoun}` : `New ${entityNoun}`}
          </DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Slug</FormLabel>
                    {!slugUnlocked && (
                      <button
                        type="button"
                        className="text-xs text-primary underline-offset-2 hover:underline"
                        onClick={() => {
                          setSlugUnlocked(true);
                          setSlugManual(true);
                        }}
                      >
                        Edit slug
                      </button>
                    )}
                  </div>
                  <FormControl>
                    <Input
                      readOnly={!slugUnlocked}
                      {...field}
                      onChange={(e) => {
                        if (slugUnlocked) setSlugManual(true);
                        field.onChange(e);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving…" : isEdit ? "Save" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
