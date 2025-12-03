import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import {
  type ComponentPropsWithoutRef,
  type ComponentRef,
  forwardRef,
  type HTMLAttributes,
  useEffect,
  useId,
  useState,
} from "react";
import { cn } from "../../lib/utils.ts";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const JSONJOY_PORTAL_ATTRIBUTE = "data-jsonjoy-portal";

const getHostJsonjoyNodes = (): Element[] => {
  if (typeof document === "undefined") {
    return [];
  }

  return Array.from(
    document.querySelectorAll(
      `.jsonjoy:not([${JSONJOY_PORTAL_ATTRIBUTE}])`,
    ),
  );
};

const isDarkClassName = (cls: string) => {
  const normalized = cls.toLowerCase();
  if (
    normalized === "dark" ||
    normalized === "dark-mode" ||
    normalized === "darkmode" ||
    normalized === "theme-dark" ||
    normalized === "vscode-dark" ||
    normalized === "vs-dark"
  ) {
    return true;
  }

  return normalized.endsWith("-dark") || normalized.endsWith("--dark");
};

const isDarkNode = (node: Element | null) => {
  if (!node) {
    return false;
  }

  const themeAttr = node.getAttribute("data-theme");
  const colorThemeAttr = node.getAttribute("data-color-theme");
  if (
    themeAttr?.toLowerCase() === "dark" ||
    colorThemeAttr?.toLowerCase() === "dark"
  ) {
    return true;
  }

  return Array.from(node.classList).some((cls) => isDarkClassName(cls));
};

const detectDarkMode = () => {
  if (typeof document === "undefined") {
    return false;
  }

  const nodes: Element[] = [];
  nodes.push(...getHostJsonjoyNodes());
  if (document.documentElement) {
    nodes.push(document.documentElement);
  }
  if (document.body) {
    nodes.push(document.body);
  }

  return nodes.some((node) => isDarkNode(node));
};

const useJsonjoyThemeClass = () => {
  const [themeClass, setThemeClass] = useState<"dark" | undefined>(() =>
    detectDarkMode() ? "dark" : undefined,
  );

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    let mounted = true;
    const updateTheme = () => {
      if (!mounted) {
        return;
      }
      setThemeClass(detectDarkMode() ? "dark" : undefined);
    };

    updateTheme();

    const attrObserver = new MutationObserver(updateTheme);

    const attrTargets = [
      document.documentElement,
      document.body,
      ...getHostJsonjoyNodes(),
    ].filter((node): node is Element => Boolean(node));

    attrTargets.forEach((target) =>
      attrObserver.observe(target, {
        attributes: true,
        attributeFilter: [
          "class",
          "data-theme",
          "data-color-theme",
        ],
      }),
    );

    const treeObserver = new MutationObserver(updateTheme);
    if (document.body) {
      treeObserver.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      mounted = false;
      attrObserver.disconnect();
      treeObserver.disconnect();
    };
  }, []);

  return themeClass;
};

const DialogOverlay = forwardRef<
  ComponentRef<typeof DialogPrimitive.Overlay>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => {
  const themeClass = useJsonjoyThemeClass();
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      data-jsonjoy-portal="true"
      className={cn(
        "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 jsonjoy",
        themeClass,
        className,
      )}
      {...props}
    />
  );
});
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = forwardRef<
  ComponentRef<typeof DialogPrimitive.Content>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, style, ...props }, ref) => {
  const dialogDescriptionId = useId();
  const themeClass = useJsonjoyThemeClass();
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        data-jsonjoy-portal="true"
        className={cn(
          "jsonjoy fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg bg-[var(--jsonjoy-background,var(--background))]",
          themeClass,
          className,
        )}
        aria-describedby={dialogDescriptionId}
        style={{ ...(style as Record<string, unknown>) }}
        {...props}
      >
        {children}
        <DialogPrimitive.Description
          id={dialogDescriptionId}
          className="sr-only"
        >
          Dialog content
        </DialogPrimitive.Description>
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className,
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className,
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = forwardRef<
  ComponentRef<typeof DialogPrimitive.Title>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className,
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = forwardRef<
  ComponentRef<typeof DialogPrimitive.Description>,
  ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
