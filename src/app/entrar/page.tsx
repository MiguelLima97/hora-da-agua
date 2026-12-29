import { redirect } from "next/navigation";
import { Suspense } from "react";
import { hasSession } from "@/lib/session";
import { AccessForm } from "./form";

async function Gate() {
  if (await hasSession()) redirect("/");
  return <AccessForm />;
}

export default function AccessPage() {
  return (
    <main className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold">Hora da Água</h1>
      <Suspense>
        <Gate />
      </Suspense>
    </main>
  );
}
