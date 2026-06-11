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

import { useCreateCategory, useUpdateCategory } from "./hooks";
import type { Category, CategoryUpdate } from "./types";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Max 100 characters"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(60, "Max 60 characters")
    .regex(SLUG_PATTERN, "Must be lowercase kebab-case (a-z, 0-9, hyphens)"),
  thumbnailUrl: z
    .string()
    .url("Must be a valid URL")
    .or(z.literal(""))
    .optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}

export function CategoryFormDialog({ open, onOpenChange, category }: Props) {
  const isEdit = category !== null;
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", slug: "", thumbnailUrl: "" },
  });

  const [slugUnlocked, setSlugUnlocked] = useState(false);
  const [slugManual, setSlugManual] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (category) {
      form.reset({
        name: category.name,
        slug: category.slug,
        thumbnailUrl: category.thumbnailUrl ?? "",
      });
      setSlugUnlocked(true);
      setSlugManual(true);
    } else {
      form.reset({ name: "", slug: "", thumbnailUrl: "" });
      setSlugUnlocked(false);
      setSlugManual(false);
    }
  }, [open, category, form]);

  const nameValue = form.watch("name");
  useEffect(() => {
    if (slugManual) return;
    form.setValue("slug", slugify(nameValue ?? ""), { shouldValidate: false });
  }, [nameValue, slugManual, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    const thumbnailUrl = values.thumbnailUrl || null;
    try {
      if (isEdit && category) {
        const patch: CategoryUpdate = {};
        if (values.name !== category.name) patch.name = values.name;
        if (values.slug !== category.slug) patch.slug = values.slug;
        if (thumbnailUrl !== category.thumbnailUrl) patch.thumbnailUrl = thumbnailUrl;
        if (Object.keys(patch).length === 0) {
          onOpenChange(false);
          return;
        }
        await updateMutation.mutateAsync({ id: category.id, input: patch });
        toast.success("Category updated");
      } else {
        await createMutation.mutateAsync({ name: values.name, slug: values.slug, thumbnailUrl });
        toast.success("Category created");
      }
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        form.setError("slug", { message: err.message || "Slug already in use" });
        return;
      }
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "New category"}</DialogTitle>
          {!isEdit && (
            <DialogDescription>
              Categories are top-level groupings used to browse games.
            </DialogDescription>
          )}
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
            <FormField
              control={form.control}
              name="thumbnailUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thumbnail URL</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://… (optional)"
                      {...field}
                      value={field.value ?? ""}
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
