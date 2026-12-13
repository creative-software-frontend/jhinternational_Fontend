"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, type SubmitHandler } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { FaPaperPlane } from "react-icons/fa"
import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api/client"
import {
  CONTACT_SUBJECTS,
  submitContact,
  type ContactPayload,
} from "@/lib/api/contact.api"

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name."),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .email("Enter a valid email address."),
  phone: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .regex(/^(?:\+?880|0)1[3-9]\d{8}$/, "Enter a valid mobile number."),
  ]),
  subject: z.enum(CONTACT_SUBJECTS),
  message: z
    .string()
    .trim()
    .min(10, "Your message must be at least 10 characters.")
    .max(2000, "Your message must be 2000 characters or fewer."),
})

type ContactFormValues = z.infer<typeof contactSchema>

const inputClassName =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary focus:outline-none aria-invalid:border-destructive aria-invalid:focus:ring-destructive"

export default function ContactForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      subject: CONTACT_SUBJECTS[0],
      message: "",
    },
  })

  const onSubmit: SubmitHandler<ContactFormValues> = async (values) => {
    const payload: ContactPayload = {
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || undefined,
      subject: values.subject,
      message: values.message.trim(),
    }

    try {
      const result = await submitContact(payload)
      toast.success(result.message)
      reset()
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "We could not send your message. Please try again."
      toast.error(message)
    }
  }

  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-full-name"
            className="mb-1.5 block text-xs font-bold text-foreground"
          >
            Full Name
          </label>
          <input
            id="contact-full-name"
            type="text"
            placeholder="Your name"
            aria-invalid={!!errors.fullName}
            aria-describedby={
              errors.fullName ? "contact-full-name-error" : undefined
            }
            className={inputClassName}
            {...register("fullName")}
          />
          {errors.fullName && (
            <p
              id="contact-full-name-error"
              role="alert"
              className="mt-1.5 text-xs text-destructive"
            >
              {errors.fullName.message}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-xs font-bold text-foreground"
          >
            Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            placeholder="name@example.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            className={inputClassName}
            {...register("email")}
          />
          {errors.email && (
            <p
              id="contact-email-error"
              role="alert"
              className="mt-1.5 text-xs text-destructive"
            >
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-phone"
            className="mb-1.5 block text-xs font-bold text-foreground"
          >
            Phone (Optional)
          </label>
          <input
            id="contact-phone"
            type="tel"
            placeholder="01XXXXXXXXX"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "contact-phone-error" : undefined}
            className={inputClassName}
            {...register("phone")}
          />
          {errors.phone && (
            <p
              id="contact-phone-error"
              role="alert"
              className="mt-1.5 text-xs text-destructive"
            >
              {errors.phone.message}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="contact-subject"
            className="mb-1.5 block text-xs font-bold text-foreground"
          >
            Subject
          </label>
          <select
            id="contact-subject"
            aria-invalid={!!errors.subject}
            aria-describedby={
              errors.subject ? "contact-subject-error" : undefined
            }
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none aria-invalid:border-destructive"
            {...register("subject")}
          >
            {CONTACT_SUBJECTS.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
          {errors.subject && (
            <p
              id="contact-subject-error"
              role="alert"
              className="mt-1.5 text-xs text-destructive"
            >
              {errors.subject.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="mb-1.5 block text-xs font-bold text-foreground"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          placeholder="Tell us how we can help..."
          aria-invalid={!!errors.message}
          aria-describedby={
            errors.message ? "contact-message-error" : undefined
          }
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary focus:outline-none aria-invalid:border-destructive aria-invalid:focus:ring-destructive"
          {...register("message")}
        />
        {errors.message && (
          <p
            id="contact-message-error"
            role="alert"
            className="mt-1.5 text-xs text-destructive"
          >
            {errors.message.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="bg-primary px-6 text-xs font-bold text-primary-foreground hover:bg-primary/90"
      >
        <FaPaperPlane />
        <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
      </Button>
    </form>
  )
}
