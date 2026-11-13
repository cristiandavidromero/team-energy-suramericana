import { cn } from "@/lib/utils";

type ContainerProps = React.ComponentProps<"div"> & {
  /** `wide` para bandas a sangre con margen; `prose` para texto largo. */
  size?: "default" | "wide" | "prose";
};

const sizes = {
  default: "max-w-7xl",
  wide: "max-w-[96rem]",
  prose: "max-w-3xl",
} as const;

export function Container({ size = "default", className, ...props }: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-5 sm:px-8 lg:px-12", sizes[size], className)}
      {...props}
    />
  );
}
