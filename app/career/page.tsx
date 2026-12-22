import { SITE_CONFIG } from "@/lib/config/site.config"
import { getJobs } from "@/lib/api/job.api"
import {
  getCompanySettings,
  getDefaultCompanySettings,
} from "@/lib/api/settings.api"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  FaArrowRight,
  FaBriefcase,
  FaEnvelope,
  FaHeadset,
  FaLocationDot,
  FaMoneyBillWave,
  FaShieldHalved,
  FaUserGraduate,
} from "react-icons/fa6"

export const metadata = {
  title: `Career Opportunities | ${SITE_CONFIG.name}`,
  description: `Join ${SITE_CONFIG.name} and build a career in the heart of Bangladesh's tech retail industry.`,
}

export const dynamic = "force-dynamic"

const benefits = [
  {
    icon: FaMoneyBillWave,
    title: "Competitive Salary",
    description: "Market-leading pay with performance bonuses.",
  },
  {
    icon: FaShieldHalved,
    title: "Health Coverage",
    description: "Medical insurance for you and your family.",
  },
  {
    icon: FaUserGraduate,
    title: "Learning & Growth",
    description: "Certification budgets and internal promotions.",
  },
  {
    icon: FaLocationDot,
    title: "Prime Dhaka Location",
    description: "Work with our team at our Dhaka office.",
  },
]

export default async function CareerPage() {
  const [jobsResult, settingsResult] = await Promise.allSettled([
    getJobs(),
    getCompanySettings({ fresh: true }),
  ])

  const jobs = jobsResult.status === "fulfilled" ? jobsResult.value : []
  const jobsFailed = jobsResult.status === "rejected"
  const companySettings =
    settingsResult.status === "fulfilled"
      ? settingsResult.value
      : getDefaultCompanySettings()
  const careersEmail = companySettings.career || SITE_CONFIG.contact.careersEmail

  const steps = [
    {
      step: "01",
      title: "Apply Online",
      description: `Send your CV and a short cover letter to ${careersEmail}`,
    },
    {
      step: "02",
      title: "Screening Call",
      description:
        "A 20-minute call with our HR team to learn about you and the role.",
    },
    {
      step: "03",
      title: "Technical or Task Interview",
      description:
        "A hands-on or scenario-based interview with the hiring manager.",
    },
    {
      step: "04",
      title: "Offer & Onboarding",
      description:
        "Welcome aboard! We'll get you set up with equipment and your team.",
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Breadcrumb & Hero */}
      <section className="page-shell px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-foreground">
              Career Opportunities
            </span>
          </div>
        </div>

        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-inverse-surface p-6 text-inverse-on-surface shadow-md sm:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl"></div>
          <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-tertiary-container/20 blur-2xl"></div>

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-fixed px-3 py-1 text-xs font-bold tracking-wider text-on-tertiary-fixed uppercase">
              <FaBriefcase size={14} />
              Careers
            </span>
            <h1 className="mt-4 font-heading text-2xl leading-tight font-black tracking-tight text-white sm:text-3xl">
              Build Your Career With {SITE_CONFIG.shortName}
            </h1>
            <p className="mt-4 max-w-xl text-base text-inverse-on-surface/85">
              We&apos;re looking for passionate people who love technology as
              much as we do. Grow your skills, earn well, and do the best work
              of your life.
            </p>
            <Button
              asChild
              className="mt-6 bg-primary text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90"
            >
              <Link href="#openings">
                <span>View Open Positions</span>
                <FaArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="page-shell px-4 pt-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
            Why Work With Us
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Perks and benefits for every team member.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon
            return (
              <Card
                key={benefit.title}
                className="group rounded-xl border-border bg-card py-0 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-6" />
                  </div>
                  <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {benefit.description}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Openings */}
      <section
        id="openings"
        className="page-shell scroll-mt-44 px-4 pt-12 sm:px-6 lg:px-8"
      >
        <div className="mb-6">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
            Open Positions
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Find your next role. We update these regularly — keep checking back.
          </p>
        </div>
        {jobsFailed ? (
          <Card className="rounded-xl border-border bg-card py-0 shadow-sm">
            <CardContent className="p-6">
              <p className="text-sm leading-relaxed text-muted-foreground">
                We could not load open positions right now. Please try again
                later or send your CV directly.
              </p>
              <div className="mt-5">
                <Button
                  asChild
                  variant="outline"
                  className="text-xs font-semibold"
                >
                  <Link href={`mailto:${careersEmail}`}>
                    <FaEnvelope />
                    <span>Email Your CV</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : jobs.length === 0 ? (
          <Card className="rounded-xl border-border bg-card py-0 shadow-sm">
            <CardContent className="p-6">
              <h3 className="font-heading text-base font-bold text-foreground">
                No open positions right now
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We don&apos;t have any active vacancies at the moment. Send us
                your CV and we&apos;ll keep it on file for future openings.
              </p>
              <div className="mt-5">
                <Button
                  asChild
                  className="bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90"
                >
                  <Link
                    href={`mailto:${careersEmail}?subject=${encodeURIComponent("Speculative Application")}`}
                  >
                    <FaEnvelope />
                    <span>Send Your CV</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {jobs.map((job) => (
              <Card
                key={job.id}
                className="group rounded-xl border-border bg-card py-0 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {job.department && (
                      <span className="rounded-full bg-surface-container px-3 py-1 text-sm font-bold text-foreground uppercase">
                        {job.department}
                      </span>
                    )}
                    {job.type && (
                      <span className="rounded-full bg-muted px-3 py-1 text-sm font-semibold text-muted-foreground">
                        {job.type}
                      </span>
                    )}
                    {job.experience && (
                      <span className="rounded-full bg-muted px-3 py-1 text-sm font-semibold text-muted-foreground">
                        {job.experience}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 font-heading text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
                    {job.title}
                  </h3>
                  {job.location && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <FaLocationDot className="text-primary" />
                      {job.location}
                    </p>
                  )}
                  {job.description && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {job.description}
                    </p>
                  )}
                  {job.deadline && (
                    <p className="mt-3 text-xs font-medium text-muted-foreground">
                      <span className="font-bold text-foreground">
                        Deadline:
                      </span>{" "}
                      {job.deadline}
                    </p>
                  )}
                  <div className="mt-5">
                    <Button
                      asChild
                      className="bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90"
                    >
                      <Link
                        href={`mailto:${careersEmail}?subject=${encodeURIComponent(`Application: ${job.title}`)}`}
                      >
                        <span>Apply Now</span>
                        <FaArrowRight />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Hiring Steps */}
      <section className="page-shell px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface-container p-6 sm:p-8">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
            How Hiring Works
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div key={step.step} className="relative">
                <span className="font-heading text-3xl font-extrabold text-primary/40">
                  {step.step}
                </span>
                <h3 className="mt-2 font-heading text-sm font-bold text-foreground sm:text-base">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-border bg-background p-5 sm:flex-row">
            <div className="flex flex-wrap items-center gap-3">
              <div className="mx-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                <FaEnvelope className="size-5" />
              </div>
              <div>
                <p className="text-center text-xs text-muted-foreground sm:text-left">
                  Don&apos;t see the right role?
                </p>
                <p className="text-center text-sm font-bold text-foreground sm:text-left">
                  Send your CV to {careersEmail}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="text-xs font-semibold">
              <Link
                href={`mailto:${careersEmail}?subject=Speculative Application`}
              >
                <FaHeadset />
                <span>Drop Us A CV</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
