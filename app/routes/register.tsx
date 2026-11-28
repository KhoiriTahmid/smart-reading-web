import { RegisterForm } from "~/features/auth/components/auth-forms";
import { AuthShell } from "~/features/auth/components/auth-shell";

export function meta() {
  return [{ title: "Create account · Smart Reading" }];
}

export default function RegisterRoute() {
  return (
    <AuthShell>
      <div className="border-line bg-card rounded-2xl border p-6 shadow-[0_2px_20px_-10px_rgba(18,21,28,0.08)] sm:p-8">
        <RegisterForm />
      </div>
    </AuthShell>
  );
}
