import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { GameThumbnail } from "@/components/GameThumbnail";
import { MultiSelect, type MultiSelectOption } from "@/components/MultiSelect";
import { slugify } from "@/lib/slug";

import { useCategoryOptions, useTagOptions } from "./hooks";
import {
  emptyFormValues,
  gameFormSchema,
  type GameFormOutput,
  type GameFormValues,
} from "./form-schema";
import type { GameDetail, GameStatus } from "./types";

export interface GameFormProps {
  mode: "create" | "edit";
  initial?: GameDetail;
  status?: GameStatus;
  onDirtyChange: (dirty: boolean) => void;
  onRegister: (handlers: GameFormHandlers) => void;
}

export interface GameFormHandlers {
  submit: () => Promise<GameFormOutput | null>;
  reset: () => void;
}

function detailToValues(game: GameDetail): GameFormValues {
  return {
    title: game.title,
    slug: game.slug,
    description: game.description ?? "",
    thumbnailUrl: game.thumbnailUrl ?? "",
    bannerUrl: game.bannerUrl ?? "",
    iconUrl: game.iconUrl ?? "",
    embedUrl: game.embedUrl,
    embedType: (game.embedType as "iframe" | "redirect") ?? "iframe",
    width: game.width ?? "",
    height: game.height ?? "",
    orientation: (game.orientation as GameFormValues["orientation"]) ?? "",
    mobileCompatible: game.mobileCompatible,
    desktopCompatible: game.desktopCompatible,
    categoryIds: game.categories.map((c) => c.id),
    tagIds: game.tags.map((t) => t.id),
  };
}

export function GameForm({
  mode,
  initial,
  status,
  onDirtyChange,
  onRegister,
}: GameFormProps) {
  const defaults = useMemo<GameFormValues>(
    () => (initial ? detailToValues(initial) : emptyFormValues()),
    [initial],
  );

  const form = useForm<GameFormValues>({
    resolver: zodResolver(gameFormSchema),
    defaultValues: defaults,
    mode: "onBlur",
  });

  const categoriesQuery = useCategoryOptions();
  const tagsQuery = useTagOptions();

  const categoryOptions = useMemo<MultiSelectOption[]>(
    () => (categoriesQuery.data ?? []).map((c) => ({ value: c.id, label: c.name })),
    [categoriesQuery.data],
  );
  const tagOptions = useMemo<MultiSelectOption[]>(
    () => (tagsQuery.data ?? []).map((t) => ({ value: t.id, label: t.name })),
    [tagsQuery.data],
  );

  const [slugManual, setSlugManual] = useState(mode === "edit");
  const [slugUnlocked, setSlugUnlocked] = useState(mode === "edit");
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  useEffect(() => {
    form.reset(defaults);
    setSlugManual(mode === "edit");
    setSlugUnlocked(mode === "edit");
  }, [defaults, mode, form]);

  const titleValue = form.watch("title");
  useEffect(() => {
    if (slugManual) return;
    form.setValue("slug", slugify(titleValue ?? ""), { shouldValidate: false });
  }, [titleValue, slugManual, form]);

  const isDirty = form.formState.isDirty;
  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onRegister({
      submit: async () => {
        const ok = await form.trigger();
        if (!ok) return null;
        const values = form.getValues();
        return gameFormSchema.parse(values);
      },
      reset: () => {
        form.reset(defaults);
        setSlugManual(mode === "edit");
        setSlugUnlocked(mode === "edit");
      },
    });
  }, [form, defaults, mode, onRegister]);

  const thumbnailUrl = form.watch("thumbnailUrl");
  const bannerUrl = form.watch("bannerUrl");
  const iconUrl = form.watch("iconUrl");
  const titleForPreview = form.watch("title") || "Game";
  const isPublished = status === "published";

  return (
    <Form {...form}>
      <form className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Display</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input autoFocus={mode === "create"} {...field} />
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
                      placeholder={mode === "create" ? "auto-generated from title" : undefined}
                      {...field}
                      onChange={(e) => {
                        if (slugUnlocked) setSlugManual(true);
                        field.onChange(e);
                      }}
                    />
                  </FormControl>
                  {isPublished && (
                    <FormDescription>
                      Changing this will break any existing links to this game.
                    </FormDescription>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea rows={5} {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Assets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <AssetField
              control={form.control}
              name="thumbnailUrl"
              label="Thumbnail URL"
              previewUrl={thumbnailUrl}
              previewTitle={titleForPreview}
              onPreview={setPreviewSrc}
            />
            <AssetField
              control={form.control}
              name="bannerUrl"
              label="Banner URL"
              previewUrl={bannerUrl}
              previewTitle={titleForPreview}
              onPreview={setPreviewSrc}
            />
            <AssetField
              control={form.control}
              name="iconUrl"
              label="Icon URL"
              previewUrl={iconUrl}
              previewTitle={titleForPreview}
              onPreview={setPreviewSrc}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Embed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="embedUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Embed URL</FormLabel>
                  <FormControl>
                    <Input type="url" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="embedType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Embed type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="iframe">iframe</SelectItem>
                        <SelectItem value="redirect">redirect</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="orientation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Orientation</FormLabel>
                    <Select
                      value={field.value || "__none__"}
                      onValueChange={(v) => field.onChange(v === "__none__" ? "" : v)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="—" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__none__">—</SelectItem>
                        <SelectItem value="landscape">Landscape</SelectItem>
                        <SelectItem value="portrait">Portrait</SelectItem>
                        <SelectItem value="both">Both</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="width"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Width</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="height"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Height</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex items-center gap-6">
              <SwitchField
                control={form.control}
                name="desktopCompatible"
                label="Desktop compatible"
              />
              <SwitchField
                control={form.control}
                name="mobileCompatible"
                label="Mobile compatible"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Taxonomy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="categoryIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categories</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={categoryOptions}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Select categories…"
                      disabled={categoriesQuery.isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tagIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={tagOptions}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Select tags…"
                      disabled={tagsQuery.isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>
      </form>
      <ImagePreviewDialog
        src={previewSrc}
        onOpenChange={(open) => !open && setPreviewSrc(null)}
      />
    </Form>
  );
}

interface FieldControl {
  control: ReturnType<typeof useForm<GameFormValues>>["control"];
}

function AssetField({
  control,
  name,
  label,
  previewUrl,
  previewTitle,
  onPreview,
}: FieldControl & {
  name: "thumbnailUrl" | "bannerUrl" | "iconUrl";
  label: string;
  previewUrl: string | undefined;
  previewTitle: string;
  onPreview: (src: string) => void;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <div className="flex items-start gap-3">
            <FormControl>
              <Input
                type="url"
                placeholder="https://…"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            {previewUrl ? (
              <button
                type="button"
                onClick={() => onPreview(previewUrl)}
                aria-label={`Preview ${label}`}
                className="rounded-md ring-offset-background transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <GameThumbnail src={previewUrl} title={previewTitle} size="sm" />
              </button>
            ) : null}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ImagePreviewDialog({
  src,
  onOpenChange,
}: {
  src: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DialogPrimitive.Root open={src !== null} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/85 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed left-[50%] top-[50%] z-50 grid translate-x-[-50%] translate-y-[-50%] place-items-center outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          aria-describedby={undefined}
        >
          <DialogPrimitive.Title className="sr-only">Image preview</DialogPrimitive.Title>
          {src && (
            <img
              src={src}
              alt="Preview"
              className="max-h-[95vh] max-w-[95vw] object-contain"
            />
          )}
          <DialogPrimitive.Close
            aria-label="Close preview"
            className="fixed right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow-lg ring-offset-background transition hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function SwitchField({
  control,
  name,
  label,
}: FieldControl & { name: "mobileCompatible" | "desktopCompatible"; label: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex items-center gap-2 space-y-0">
          <FormControl>
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </FormControl>
          <FormLabel className="cursor-pointer">{label}</FormLabel>
        </FormItem>
      )}
    />
  );
}
