"use client";

import { AddButton } from "@/components/store/add-button";
import { useAddToCart, type AddTarget } from "@/components/store/use-add-to-cart";

export function AddToCartButton(props: AddTarget) {
  const { add, added, limit } = useAddToCart(props);
  return (
    <div className="w-full">
      <AddButton added={added} name={props.name} onClick={() => add(1)} className="w-full px-4" />
      {limit ? (
        <p role="status" className="mt-2 text-center text-xs text-muted">
          {limit}
        </p>
      ) : null}
    </div>
  );
}
