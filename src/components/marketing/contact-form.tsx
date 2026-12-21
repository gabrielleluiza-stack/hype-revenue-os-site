"use client";

import { useState, type FormEvent } from "react";
import { Mail, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { mailLink, whatsappLink } from "@/lib/site";
import { buildLeadMessage, validateLead, type Lead, type LeadErrors } from "@/lib/lead";

const FIELDS: { key: keyof Lead; label: string; type: string; autoComplete: string }[] = [
  { key: "name", label: "Nome", type: "text", autoComplete: "name" },
  { key: "company", label: "Empresa", type: "text", autoComplete: "organization" },
  { key: "email", label: "E-mail", type: "email", autoComplete: "email" },
  { key: "whatsapp", label: "WhatsApp", type: "tel", autoComplete: "tel" },
  { key: "role", label: "Cargo", type: "text", autoComplete: "organization-title" },
];

export function ContactForm({ initialNeed }: { initialNeed: string }) {
  const [lead, setLead] = useState<Lead>({ name: "", company: "", email: "", whatsapp: "", role: "", need: initialNeed });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [ready, setReady] = useState(false);

  const update = (key: keyof Lead, value: string) => {
    setLead({ ...lead, [key]: value });
    setErrors({ ...errors, [key]: undefined });
    setReady(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateLead(lead);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    setReady(true);
  };

  const message = buildLeadMessage(lead);

  return (
    <form noValidate onSubmit={submit} className="grid gap-5 rounded-3xl border p-6 sm:grid-cols-2 sm:p-9">
      {FIELDS.map((f) => (
        <div key={f.key} className="flex flex-col gap-1.5">
          <Label htmlFor={f.key}>{f.label}</Label>
          <Input
            id={f.key}
            name={f.key}
            type={f.type}
            autoComplete={f.autoComplete}
            value={lead[f.key]}
            aria-invalid={!!errors[f.key]}
            aria-describedby={errors[f.key] ? `${f.key}-erro` : undefined}
            onChange={(e) => update(f.key, e.target.value)}
          />
          {errors[f.key] && (
            <p id={`${f.key}-erro`} className="text-sm font-semibold text-destructive">
              {errors[f.key]}
            </p>
          )}
        </div>
      ))}
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="need">O que você precisa</Label>
        <Textarea
          id="need"
          name="need"
          rows={5}
          maxLength={800}
          value={lead.need}
          aria-invalid={!!errors.need}
          aria-describedby={errors.need ? "need-erro" : undefined}
          onChange={(e) => update("need", e.target.value)}
        />
        {errors.need && (
          <p id="need-erro" className="text-sm font-semibold text-destructive">
            {errors.need}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2">
        {!ready ? (
          <Button type="submit" size="lg" className="self-start">
            Revisar e enviar
          </Button>
        ) : (
          <div role="status" className="flex flex-col gap-3 rounded-2xl bg-accent p-5">
            <p className="font-semibold">Mensagem pronta. Escolha por onde enviar: ela abre no seu aplicativo para você conferir.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild>
                <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden /> Enviar pelo WhatsApp
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={mailLink(`Hype Revenue OS: ${lead.company}`, message)}>
                  <Mail aria-hidden /> Enviar por e-mail
                </a>
              </Button>
            </div>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Nada é enviado a um servidor. O envio acontece pelo seu WhatsApp ou e-mail, depois que você confere a mensagem.
        </p>
      </div>
    </form>
  );
}
