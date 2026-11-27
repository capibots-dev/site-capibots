import { Link } from 'react-router-dom';
import { Quote } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import testimonialsData from '@/data/testimonials.json';
import blogData from '@/data/blog.json';

export type Testimonial = {
  id: string;
  season: number;
  name: string;
  role: string;
  organization: string;
  date: string;
  quote: string;
  passages: string[];
  post?: string;
};

const testimonials = testimonialsData as Testimonial[];

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const Author = ({ t }: { t: Testimonial }) => (
  <footer className="mt-3 text-sm">
    <p className="font-semibold text-foreground">{t.name}</p>
    <p className="text-muted-foreground">
      {t.role}, {t.organization} · {formatDate(t.date)}
    </p>
  </footer>
);

// Versão completa, usada dentro de um post pela linha [depoimento:id]
export const TestimonialFull = ({ id }: { id: string }) => {
  const t = testimonials.find((item) => item.id === id);
  if (!t) return null;
  return (
    <figure className="not-prose my-6 rounded-lg border-l-4 border-primary bg-muted/40 p-5">
      <Quote className="mb-2 h-6 w-6 text-primary" aria-hidden="true" />
      <blockquote className="space-y-3 text-muted-foreground leading-relaxed">
        {t.passages.map((passage, i) => (
          <p key={i}>“{passage}”</p>
        ))}
      </blockquote>
      <Author t={t} />
    </figure>
  );
};

// Faixa da página do projeto: uma citação curta por pessoa
export const TestimonialsStrip = ({ season }: { season: number }) => {
  const today = new Date().toISOString().slice(0, 10);
  const items = testimonials.filter((t) => t.season === season && t.date <= today);
  if (items.length === 0) return null;

  const postId = items.find((t) => t.post)?.post;
  const post = postId ? blogData.find((p) => p.id === postId && p.date <= today) : undefined;

  return (
    <Card className="border-primary/40 shadow-md">
      <CardContent className="p-6">
        <h2 className="text-2xl font-bold mb-1 text-gradient">O que dizem sobre o Capi-Aprende</h2>
        <p className="text-sm text-muted-foreground mb-5">
          Depoimentos de quem viu o aplicativo em uso ou apresentado de perto.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {items.map((t) => (
            <figure key={t.id} className="flex flex-col rounded-lg border bg-muted/30 p-4">
              <Quote className="mb-2 h-5 w-5 text-primary" aria-hidden="true" />
              <blockquote className="flex-1 text-sm text-muted-foreground leading-relaxed">“{t.quote}”</blockquote>
              <Author t={t} />
            </figure>
          ))}
        </div>
        {post && (
          <Button asChild variant="outline" className="mt-5">
            <Link to={`/blog/${post.id}`}>Ler os depoimentos completos</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
