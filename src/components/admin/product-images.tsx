/* eslint-disable @next/next/no-img-element -- pre-generated variants */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionButton, quietButton } from "@/components/admin/api-form";
import type { FormLabels } from "@/lib/admin-i18n";
import { imageUrl, variantWidthsFor } from "@/lib/images";

const MAX_WIDTH = 1600;

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

/** Resizes in the browser: the Worker cannot process images within its CPU limit. */
async function variants(file: File) {
  const source = await createImageBitmap(file);
  const width = Math.min(source.width, MAX_WIDTH);
  const height = Math.round((source.height * width) / source.width);
  const form = new FormData();
  form.set("width", String(width));
  form.set("height", String(height));
  for (const size of variantWidthsFor(width)) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = Math.round((source.height * size) / source.width);
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    let blob = await encode(canvas, "image/webp");
    // Some browsers (Safari) cannot write WebP and return PNG instead.
    if (blob?.type !== "image/webp") blob = await encode(canvas, "image/jpeg");
    if (!blob) throw new Error("encode");
    form.set(`w${size}`, blob);
  }
  source.close();
  return form;
}

export function ProductImages({
  productId,
  images,
  labels,
  text,
}: {
  productId: string;
  images: { id: string; r2KeyBase: string; width: number; isPrimary: boolean }[];
  labels: FormLabels;
  text: Record<"add" | "uploading" | "main" | "makeMain" | "up" | "down" | "remove", string>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/products/${productId}/images`, {
        method: "POST",
        body: await variants(file),
      });
      if (!response.ok) throw new Error("upload");
      router.refresh();
    } catch {
      setError(labels.failed);
    }
    setBusy(false);
  }

  return (
    <div>
      <ul className="flex flex-wrap gap-4">
        {images.map((image, index) => {
          const action = (name: string) => `/api/admin/images/${image.id}/${name}`;
          return (
            <li key={image.id} className="w-36 space-y-1.5">
              <img
                src={imageUrl(image.r2KeyBase, variantWidthsFor(image.width)[0]!)}
                alt=""
                className="h-44 w-36 rounded-lg border border-hairline object-cover"
              />
              {image.isPrimary ? (
                <p className="text-xs font-semibold">{text.main}</p>
              ) : (
                <ActionButton url={action("main")} labels={labels}>
                  {text.makeMain}
                </ActionButton>
              )}
              <div className="flex flex-wrap gap-1.5">
                <ActionButton url={action("up")} labels={labels} disabled={index === 0}>
                  {text.up}
                </ActionButton>
                <ActionButton
                  url={action("down")}
                  labels={labels}
                  disabled={index === images.length - 1}
                >
                  {text.down}
                </ActionButton>
                <ActionButton url={action("delete")} labels={labels} confirm>
                  {text.remove}
                </ActionButton>
              </div>
            </li>
          );
        })}
      </ul>
      <label className={`${quietButton} mt-4 inline-block cursor-pointer`}>
        {busy ? text.uploading : text.add}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = "";
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
