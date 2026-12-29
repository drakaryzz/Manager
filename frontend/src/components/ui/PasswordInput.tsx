import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { IconButton } from "./IconButton";
import { Input, type InputProps } from "./Input";

type PasswordInputProps = Omit<InputProps, "type" | "trailing">;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(props, ref) {
    const [visible, setVisible] = useState(false);
    const text = visible ? "Ocultar contraseña" : "Mostrar contraseña";
    const Icon = visible ? EyeOff : Eye;

    return (
      <Input
        {...props}
        ref={ref}
        type={visible ? "text" : "password"}
        trailing={
          <IconButton
            onClick={() => setVisible((prev) => !prev)}
            disabled={props.disabled}
            aria-label={text}
            aria-pressed={visible}
            aria-controls={props.id}
            title={text}
            className="absolute right-1.5 top-1/2 -translate-y-1/2"
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        }
      />
    );
  },
);
