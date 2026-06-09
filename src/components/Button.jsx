import React from "react";

const VARIANT_CLASS = {
  primary: "btn--primary",
  secondary: "btn--secondary",
  tertiary: "btn--tertiary",
};

export default function Button({
  variant = "primary",
  children,
  className = "",
  type = "button",
  disabled = false,
  onClick,
  ...rest
}) {
  const cls = [
    "btn",
    VARIANT_CLASS[variant] || VARIANT_CLASS.primary,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={cls}
      disabled={disabled}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
}
