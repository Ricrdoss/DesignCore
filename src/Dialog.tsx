import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { Icon } from "./icons.js";

type DialogProps = ComponentPropsWithoutRef<"dialog"> & {
  onDismiss: () => void;
};

export function Dialog({ onDismiss, ...props }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const dismissed = useRef(false);
  function dismiss() {
    if (dismissed.current) return;
    dismissed.current = true;
    onDismiss();
  }
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dismissed.current = false;
    dialog.showModal();
    return () => {
      dismissed.current = true;
      dialog.close();
    };
  }, []);
  return (
    <dialog
      {...props}
      ref={ref}
      onCancel={dismiss}
      onClose={(event) => {
        if (!event.currentTarget.open) dismiss();
      }}
      onClick={(event) => {
        const dialog = event.currentTarget;
        if (event.target !== dialog) return;
        const { left, right, top, bottom } = dialog.getBoundingClientRect();
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          dismiss();
      }}
    />
  );
}

export function CloseButton({
  label = "Close",
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="icon"
      data-close=""
      aria-label={label}
      onClick={onClick}
    >
      <Icon name="X" />
    </button>
  );
}
