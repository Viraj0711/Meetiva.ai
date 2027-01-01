import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Mail, MapPin, Phone } from 'lucide-react';
import { contactFormSchema, zodResolver, type SchemaOutput } from '@/lib/validation';

type ContactFormData = SchemaOutput<typeof contactFormSchema>;

const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (data: ContactFormData) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    console.log('Contact form submitted:', data);
    setSubmitted(true);
    reset();
  };

  return (
    <div className="relative min-h-screen bg-background overflow-hidden">
      <nav className="relative z-10 container mx-auto px-4 sm:px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">M</div>
          <span className="font-medium text-foreground text-lg">Meetiva</span>
        </div>
      </nav>

      <section className="relative z-10 container mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <div className="max-w-3xl">
          <div className="text-center mb-12">
            <h1 className="font-medium text-2xl mb-4">Get in touch</h1>
            <p className="text-muted-foreground">Have questions? Send us a message and we'll respond as soon as possible.</p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <Card className="p-8">
              <h2 className="font-medium text-base mb-6">Send us a message</h2>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {submitted && (
                  <div className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
                    Thank you! We'll get back to you soon.
                  </div>
                )}
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-foreground mb-2">Name</label>
                  <Input
                    type="text"
                    id="contact-name"
                    placeholder="Your name"
                    {...register('name')}
                    error={errors.name?.message}
                  />
                  {errors.name?.message && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-foreground mb-2">Email</label>
                  <Input
                    type="email"
                    id="contact-email"
                    placeholder="your.email@company.com"
                    {...register('email')}
                    error={errors.email?.message}
                  />
                  {errors.email?.message && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-medium text-foreground mb-2">Subject</label>
                  <Input
                    type="text"
                    id="contact-subject"
                    placeholder="How can we help?"
                    {...register('subject')}
                    error={errors.subject?.message}
                  />
                  {errors.subject?.message && <p className="text-xs text-destructive mt-1">{errors.subject.message}</p>}
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-xs font-medium text-foreground mb-2">Message</label>
                  <textarea
                    rows={5}
                    id="contact-message"
                    className={`w-full rounded-lg border border-input bg-input-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none ${errors.message?.message ? 'border-destructive' : ''}`}
                    placeholder="Tell us more about your needs…"
                    {...register('message')}
                  />
                  {errors.message?.message && <p className="text-xs text-destructive mt-1">{errors.message.message}</p>}
                </div>
                <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                  {isSubmitting ? 'Sending…' : 'Send message'}
                </Button>
              </form>
            </Card>

            <div className="space-y-6">
              <div className="p-6 rounded-lg border border-border bg-card">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm">
                    <Mail size={16} />
                  </div>
                  <div>
                    <h3 className="font-medium text-sm">Email</h3>
                    <p className="text-sm text-muted-foreground">support@meetiva.ai</p>
                    <p className="text-sm text-muted-foreground">sales@meetiva.ai</p>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-lg border border-border bg-card">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm">
                    <Phone size={16} />
                  </div>
                  <div>
                    <h3 className="font-medium text-sm">Phone</h3>
                    <p className="text-sm text-muted-foreground">+1 (555) 123-4567</p>
                    <p className="text-xs text-muted-foreground">Mon–Fri 9am–6pm EST</p>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-lg border border-border bg-card">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <h3 className="font-medium text-sm">Office</h3>
                    <p className="text-sm text-muted-foreground">
                      123 Innovation Drive<br />
                      San Francisco, CA 94102<br />
                      United States
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-background px-6 py-8">
        <div className="mx-auto max-w-6xl text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Meetiva, Inc. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default ContactPage;
