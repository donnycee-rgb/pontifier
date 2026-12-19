import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./Input";
import "./PasswordInput.css";

export function PasswordInput({ label, id, name, ...rest }) {
  const [visible, setVisible] = useState(false);
  const inputId = id || name;

  return (
    <div className="ui-pw">
      <Input
        id={inputId}
        name={name}
        label={label}
        type={visible ? "text" : "password"}
        className="ui-pw-input"
        {...rest}
      />
      <button
        type="button"
        className="ui-pw-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}
