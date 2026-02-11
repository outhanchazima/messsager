import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ collapsed }: { collapsed?: boolean }) {
  const { theme, setTheme } = useTheme();

  const options = [
    { value: "light" as const, icon: Sun, label: "Light" },
    { value: "dark" as const, icon: Moon, label: "Dark" },
    { value: "system" as const, icon: Monitor, label: "System" },
  ];

  if (collapsed) {
    // Cycle through themes on click when collapsed
    const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
    const current = options.find((o) => o.value === theme)!;
    const Icon = current.icon;

    return (
      <button
        onClick={() => setTheme(next)}
        title={`Theme: ${current.label}`}
        className="flex h-10 w-full items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
      {options.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          title={label}
          className={cn(
            "flex h-7 flex-1 items-center justify-center rounded-md text-xs transition-colors",
            theme === value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}
