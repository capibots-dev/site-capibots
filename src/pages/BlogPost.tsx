import { useParams, Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar, User, ArrowLeft, Share2, Play } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { TestimonialFull } from '@/components/Testimonials';
import blogData from '@/data/blog.json';
import { isNewsPost } from '@/lib/blog';
import { trackEvent } from '@/lib/analytics';
import { usePageMeta } from '@/hooks/usePageMeta';
import { postMeta, notFoundMeta } from '@/lib/pageMeta';

type GalleryImage = string | { src: string; alt?: string };

const renderBold = (text: string) =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  );

const renderInline = (text: string) =>
  text.split(/\[([^\]]+)\]\(([^)]+)\)/g).map((part, i, parts) => {
    if (i % 3 === 0) return <span key={i}>{renderBold(part)}</span>;
    if (i % 3 === 1) {
      return (
        <a
          key={i}
          href={parts[i + 1]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline hover:opacity-80"
        >
          {part}
        </a>
      );
    }
    return null;
  });

const YOUTUBE_LINE = /^\[youtube\]\(\s*(\S+?)(?:\s+"([^"]*)")?\s*\)\s*$/;

const parseYouTube = (url: string) => {
  const id = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/
  )?.[1];
  return id ? { id, vertical: url.includes('/shorts/') } : null;
};

// Mostra só a miniatura; o iframe (youtube-nocookie) só é carregado quando a pessoa clica
const YouTubeEmbed = ({ id, vertical, title }: { id: string; vertical: boolean; title: string }) => {
  const [playing, setPlaying] = useState(false);
  const play = () => {
    setPlaying(true);
    trackEvent('video_play', { video_id: id, page_path: window.location.pathname });
  };
  return (
    <figure className="my-6 not-prose">
      <div
        className={`relative mx-auto overflow-hidden rounded-lg bg-black ${
          vertical ? 'aspect-[9/16] max-w-[320px]' : 'aspect-video w-full'
        }`}
      >
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 w-full h-full"
          />
        ) : (
          <button
            type="button"
            onClick={play}
            aria-label={`Assistir: ${title}`}
            className="group absolute inset-0 w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                <Play className="h-7 w-7 ml-1" fill="currentColor" />
              </span>
            </span>
          </button>
        )}
      </div>
      {title && <figcaption className="mt-2 text-center text-sm text-muted-foreground">{title}</figcaption>}
    </figure>
  );
};

const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/;
const GALLERY_MARKER = '[galeria]';
const TESTIMONIAL_LINE = /^\[depoimento:([\w-]+)\]\s*$/;

const BlogPost = () => {
  const { slug } = useParams();
  const { toast } = useToast();
  const [openImage, setOpenImage] = useState<{ src: string; alt: string } | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const post = blogData.find((p) => p.id === slug && p.date <= today);
  usePageMeta(post ? postMeta(post) : notFoundMeta);

  const others = blogData
    .filter((p) => p.id !== slug && p.date <= today && isNewsPost(p))
    .sort((a, b) => b.date.localeCompare(a.date));
  const sameCategory = others.filter((p) => p.category === post?.category);
  const relatedPosts = post
    ? [...sameCategory, ...others.filter((p) => p.category !== post.category)].slice(0, 3)
    : [];

  useEffect(() => {
    if (post) trackEvent('blog_read', { post_id: post.id, category: post.category, season: (post as { season?: number }).season });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post?.id]);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: post?.title, text: post?.excerpt, url });
      } catch {
        // usuário cancelou o compartilhamento
      }
      return;
    }
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      // Clipboard API indisponível (ex.: página fora de HTTPS/localhost); tenta o método antigo
      const input = document.createElement('textarea');
      input.value = url;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(input);
    }
    toast(
      copied
        ? { title: 'Link copiado!', description: 'Cole onde quiser compartilhar.' }
        : { title: 'Não foi possível copiar o link', description: url }
    );
  };

  const rawGallery = (post as { images?: GalleryImage[] } | undefined)?.images ?? [];
  const gallery = rawGallery.map((img, i) => {
    const fallback = rawGallery.length > 1 ? `Foto ${i + 1} de ${rawGallery.length}: ${post?.title ?? ''}` : post?.title ?? '';
    return typeof img === 'string' ? { src: img, alt: fallback } : { src: img.src, alt: img.alt || fallback };
  });

  const renderGallery = (images: { src: string; alt: string }[], key: string | number) => {
    if (images.length === 1) {
      return (
        <button
          key={key}
          type="button"
          onClick={() => setOpenImage(images[0])}
          aria-label={`Ampliar: ${images[0].alt}`}
          className="block w-full my-6 overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img src={images[0].src} alt={images[0].alt} loading="lazy" className="w-full h-auto" />
        </button>
      );
    }
    return (
      <div key={key} className="grid grid-cols-2 md:grid-cols-3 gap-3 my-6">
        {images.map((img) => (
          <button
            key={img.src}
            type="button"
            onClick={() => setOpenImage(img)}
            aria-label={`Ampliar: ${img.alt}`}
            className="aspect-square overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={img.src}
              alt={img.alt}
              loading="lazy"
              className="w-full h-full object-cover hover:scale-105 transition-transform"
            />
          </button>
        ))}
      </div>
    );
  };

  const contentLines = post?.content.split('\n') ?? [];
  const headings = contentLines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => line.startsWith('## '))
    .map(({ line, index }) => ({ id: `secao-${index}`, text: line.replace('## ', '').replace(/\*\*|\[([^\]]+)\]\([^)]+\)/g, '$1') }));
  const hasGalleryMarker = contentLines.some((l) => l.trim() === GALLERY_MARKER);

  const _legacy = {
      'empreendedorismo-futsal': {
          title: 'Equipe Capibots promove ação de empreendedorismo no Torneio de Futsal',
          date: '14/06/2025',
          author: 'Equipe Capibots',
          excerpt: 'Durante o campeonato de futsal do Colégio Batista Mineiro, nossa equipe organizou uma ação de vendas para arrecadar fundos para o TBR 2025.',
          content: `A equipe Capibots realizou uma importante ação de empreendedorismo durante o Torneio de Futsal do Colégio Batista Mineiro, Unidade Martins, que aconteceu na manhã do dia 14 de junho de 2025.
    
    ## Uma Oportunidade de Empreendedorismo
    
    O campeonato, que foi uma disputa entre as crianças do 4º e 5º ano do Colégio Batista Mineiro, se tornou uma excelente oportunidade para nossa equipe colocar em prática conceitos de empreendedorismo e gestão de negócios.
    
    ## Produtos Oferecidos
    
    Nossa equipe foi a única autorizada a vender produtos durante o evento, oferecendo uma variedade de itens:
    
    ### 🍴 Lanches e Snacks
    - Combo Salgadinhos (5 unidades) - R$ 8,00
    - Cachorro Quente completo - R$ 8,00
    
    ### 🍭 Sobremesas
    - Balas Fini variadas - R$ 8,00
    - Chocolates diversos
    
    ### 🥤 Bebidas
    - Água (com ou sem gás) - R$ 3,00
    - Refrigerante 200ml - R$ 4,00
    
    ## Objetivo da Ação
    
    Todo valor arrecadado durante esta ação será destinado exclusivamente às ações de preparação da equipe Capibots para o TBR 2025 (Torneio Brasil de Robótica), que terá sua primeira fase interna acontecendo no dia 28 de junho.
    
    ## Aprendizados Importantes
    
    Esta experiência proporcionou aos integrantes da equipe:
    
    ✅ **Gestão de Estoque**: Controle de produtos e quantidades
    ✅ **Atendimento ao Cliente**: Relacionamento com compradores
    ✅ **Gestão Financeira**: Controle de vendas e troco
    ✅ **Trabalho em Equipe**: Coordenação entre todos os membros
    ✅ **Responsabilidade**: Cumprimento de horários e compromissos
    
    ## Conexão com a Robótica
    
    Esta ação de empreendedorismo demonstra que os valores da robótica educacional vão além da programação e construção de robôs. Incluem também:
    
    - **Inovação**: Encontrar soluções criativas para arrecadar fundos
    - **Planejamento**: Organizar toda a logística da venda
    - **Sustentabilidade**: Garantir recursos para projetos futuros
    - **Responsabilidade Social**: Contribuir com a comunidade escolar
    
    Estamos muito orgulhosos desta iniciativa que demonstra o espírito empreendedor e a determinação da equipe Capibots em buscar recursos próprios para participar do TBR 2025! 🤖🏆`,
          category: 'Ações Empreendedoras',
          readTime: '4 min',
          image: '🏆'
        },
        'divulgacao-batista-mineiro': {
          title: 'Equipe Capibots promove ação de divulgação no Colégio Batista Mineiro',
          date: '06/06/2025',
          author: 'Equipe Capibots',
          excerpt: 'Ação de divulgação no período da tarde resultou em crescimento significativo de seguidores e maior visibilidade da equipe.',
          content: `A equipe Capibots realizou uma ação especial de divulgação no Colégio Batista Mineiro que foi um verdadeiro sucesso!
    
    📅 **Quando**: Durante o horário de início das aulas do período da tarde
    👥 **Participação**: Todas as crianças da equipe estiveram presentes
    🍭 **Estratégia**: Distribuição de pirulitos para alunos e pais
    📱 **Objetivo**: Convidar pessoas a seguir nosso Instagram @equipecapibots
    
    ## Resultados Incríveis!
    
    Nossa estratégia de divulgação teve resultados que superaram nossas expectativas:
    
    ✅ **Meta Alcançada**: Ultrapassamos a marca de 300 seguidores no Instagram
    🎯 **Próximo Objetivo**: Estamos a caminho dos 400 seguidores!
    🤝 **Engajamento**: Maior interação com a comunidade escolar
    🌟 **Visibilidade**: Crescimento da consciência sobre nosso trabalho em robótica
    
    ## A Importância da Comunidade
    
    Esta ação demonstra como o apoio da comunidade é fundamental para o crescimento da nossa equipe. Cada novo seguidor representa:
    
    - Uma pessoa interessada em robótica educacional
    - Potencial apoio para nossos projetos futuros
    - Ampliação da rede de pessoas que valorizam STEM
    - Oportunidade de inspirar outros jovens
    
    Agradecemos a todos que nos seguiram e continuam acompanhando nossa jornada. Juntos, estamos construindo uma comunidade que valoriza a ciência, tecnologia e inovação!
    
    Siga nosso Instagram @equipecapibots e acompanhe todas as novidades dos nossos projetos de robótica! 🤖✨`,
          category: 'Divulgação',
          readTime: '2 min',
          image: '📱'
        },
        'capibots-campea-torneio-interno-2025': 
        {
          "title": "Capibots é campeã do Torneio Interno do Colégio Batista Mineiro",
          "date": "2025-06-28",
          "author": "Equipe Capibots",
          "excerpt": "A equipe Capibots conquistou o título de campeã do Torneio Interno de Robótica do Colégio Batista Mineiro, etapa preparatória para o TBR 2025.",
          "content": "A equipe Capibots venceu o torneio interno realizado no Colégio Batista Mineiro, unidade Granja Marileusa, em Uberlândia. O evento, que contou com o apoio das famílias e professores, foi uma oportunidade de testar os conhecimentos adquiridos ao longo do semestre e fortalecer a integração entre as equipes. Além das provas de campo, os Capibots apresentaram seu projeto científico CerradoTech, recebendo elogios pela criatividade e impacto ambiental da proposta.",
          "category": "Competições",
          "readTime": "4 min",
          "image": "🏆"
        },
        'capibots-visita-nepsem-ufu': {
          "title": "Capibots apresenta CerradoTech ao Núcleo de Estudos e Pesquisa em Sementes da UFU",
          "date": "2025-04-05",
          "author": "Equipe Capibots",
          "excerpt": "A equipe apresentou o projeto CerradoTech a pesquisadores da UFU, discutindo a importância da regeneração do bioma e o papel da tecnologia.",
          "content": "Os integrantes da Capibots realizaram uma visita técnica ao Núcleo de Estudos e Pesquisa em Sementes (NEPSEM) da Universidade Federal de Uberlândia (UFU). Durante o encontro, os alunos apresentaram o CerradoTech — uma plataforma colaborativa voltada à regeneração inteligente do Cerrado — e conheceram o trabalho dos pesquisadores em coleta, armazenamento e germinação de sementes nativas. A atividade contribuiu para o aprimoramento científico do projeto e fortaleceu a integração entre educação básica e universidade.",
          "category": "Trabalhos de Campo",
          "readTime": "4 min",
          "image": "🌱"
        },
        'capibots-visita-peiropolis': {
          "title": "Capibots realiza visita técnica ao Museu de Peirópolis",
          "date": "2025-05-11",
          "author": "Equipe Capibots",
          "excerpt": "A visita ao Complexo Paleontológico de Peirópolis ampliou os conhecimentos científicos e ambientais dos integrantes da equipe.",
          "content": "A equipe Capibots realizou uma visita ao Museu dos Dinossauros e ao Centro de Pesquisas Paleontológicas Llewellyn Ivor Price, em Peirópolis (Uberaba-MG). A atividade integrou o plano de formação científica da equipe e permitiu aos alunos compreender a importância do patrimônio natural e da preservação ambiental. O grupo também fez conexões entre a história geológica da região e os ecossistemas atuais do Cerrado.",
          "category": "Educação Científica",
          "readTime": "3 min",
          "image": "🦖"
        },
        'capibots-participa-vi-simposio-biodiversidade': {
          "title": "Capibots participa do VI Simpósio de Conservação da Biodiversidade do Cerrado",
          "date": "2025-10-20",
          "author": "Equipe Capibots",
          "excerpt": "Projeto CerradoTech foi apresentado no VI Simpósio de Conservação da Biodiversidade do Cerrado, realizado na Universidade Federal de Uberlândia.",
          "content": "A equipe Capibots participou do VI Simpósio de Conservação da Biodiversidade do Cerrado, evento científico que reuniu pesquisadores, estudantes e organizações ambientais na UFU. O grupo apresentou o projeto CerradoTech na forma de banner, destacando sua contribuição para a regeneração inteligente do bioma e o uso da tecnologia como ferramenta de educação e engajamento. A participação marcou a integração entre ciência, tecnologia e conservação ambiental.",
          "category": "Divulgação Científica",
          "readTime": "4 min",
          "image": "🎓"
        },
        'capibots-divulga-parceria-soucerrado': {
          "title": "Capibots firma parceria com o perfil @soucerrado",
          "date": "2025-09-12",
          "author": "Equipe Capibots",
          "excerpt": "A equipe estabeleceu uma parceria de comunicação e divulgação com o projeto @soucerrado, ampliando o alcance do CerradoTech nas redes sociais.",
          "content": "Com o objetivo de ampliar o impacto de suas ações e difundir informações sobre o bioma Cerrado, a Capibots estabeleceu uma parceria com o perfil ambiental @soucerrado, reconhecido por promover a conscientização ecológica e valorizar a biodiversidade brasileira. A colaboração tem permitido a divulgação de conteúdos educativos, curiosidades sobre espécies nativas e atualizações sobre o desenvolvimento da plataforma CerradoTech.",
          "category": "Parcerias",
          "readTime": "3 min",
          "image": "🤝"
        },
        'capibots-acao-estande-paufurado': {
          "title": "Capibots participa de evento ambiental no Parque Pau Furado",
          "date": "2025-09-22",
          "author": "Equipe Capibots",
          "excerpt": "Equipe apresentou o projeto CerradoTech em estande interativo durante evento de educação ambiental no Parque Estadual do Pau Furado.",
          "content": "Durante o evento de educação ambiental promovido no Parque Estadual do Pau Furado, a equipe Capibots montou um estande interativo apresentando o CerradoTech. Os visitantes puderam conhecer as funcionalidades da plataforma, como o simulador de reflorestamento e o banco de sementes. Além disso, os alunos explicaram a importância da regeneração do Cerrado e promoveram atividades educativas para o público infantil e adulto.",
          "category": "Trabalhos de Campo",
          "readTime": "4 min",
          "image": "🌳"
        }
  };

  if (!post) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Post não encontrado</h1>
          <Button asChild>
            <Link to="/blog">Voltar ao Blog</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      
      {/* Hero Section */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <Button asChild variant="outline" className="mb-6">
            <Link to="/blog">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar ao Blog
            </Link>
          </Button>
          
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-4 mb-4">
              <Badge>{post.category}</Badge>
              <span className="text-sm text-muted-foreground">{post.readTime} de leitura</span>
            </div>

            <h1 className="text-2xl md:text-4xl font-bold mb-5 text-gradient">
              {post.title}
            </h1>
            
            <div className="flex items-center gap-6 text-muted-foreground mb-8">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" aria-hidden="true" />
                <time dateTime={post.date}>
                  {new Date(`${post.date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </time>
              </div>
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2" aria-hidden="true" />
                {post.author}
              </div>
            </div>
            
            <div className="flex gap-4">
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="h-4 w-4 mr-2" />
                Compartilhar
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Article Content */}
      <section className="py-12 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <Card>
              <CardContent className="p-6 md:p-8">
                <div className="h-56 md:h-80 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center mb-8">
                  {post.image.startsWith('/') ? (
                    <img src={post.image} alt={post.title} className="w-full h-full object-cover rounded-lg" />
                  ) : (
                    <span className="text-8xl" aria-hidden="true">{post.image}</span>
                  )}
                </div>

                {gallery.length > 0 && !hasGalleryMarker && renderGallery(gallery, 'top')}

                {headings.length >= 3 && (
                  <nav aria-label="Neste post" className="mb-8 rounded-lg border bg-muted/30 p-4">
                    <p className="mb-2 text-sm font-semibold">Neste post</p>
                    <ol className="list-decimal space-y-1 pl-5 text-sm">
                      {headings.map((h) => (
                        <li key={h.id}>
                          <a href={`#${h.id}`} className="text-primary underline-offset-2 hover:underline">{h.text}</a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                )}

                <div className="prose prose-lg max-w-prose mx-auto">
                  {contentLines.map((paragraph, index) => {
                    if (paragraph.trim() === GALLERY_MARKER) {
                      return gallery.length > 0 ? renderGallery(gallery, index) : null;
                    }
                    const testimonialMatch = paragraph.match(TESTIMONIAL_LINE);
                    if (testimonialMatch) {
                      return <TestimonialFull key={index} id={testimonialMatch[1]} />;
                    }
                    const youtubeMatch = paragraph.match(YOUTUBE_LINE);
                    const video = youtubeMatch ? parseYouTube(youtubeMatch[1]) : null;
                    if (youtubeMatch && video) {
                      return <YouTubeEmbed key={index} {...video} title={youtubeMatch[2] ?? ''} />;
                    }
                    const imageMatch = paragraph.match(IMAGE_LINE);
                    if (imageMatch) {
                      // linhas de imagem consecutivas formam um grupo, renderizado na primeira
                      if (index > 0 && IMAGE_LINE.test(contentLines[index - 1])) return null;
                      const group: { src: string; alt: string }[] = [];
                      for (let i = index; i < contentLines.length; i++) {
                        const m = contentLines[i].match(IMAGE_LINE);
                        if (!m) break;
                        group.push({ src: m[2], alt: m[1] || `Foto: ${post.title}` });
                      }
                      return renderGallery(group, index);
                    }
                    if (paragraph.startsWith('## ')) {
                      return (
                        <h2 key={index} id={`secao-${index}`} className="text-2xl font-bold mt-8 mb-4 text-gradient scroll-mt-24">
                          {renderInline(paragraph.replace('## ', ''))}
                        </h2>
                      );
                    }
                    if (paragraph.startsWith('### ')) {
                      return (
                        <h3 key={index} className="text-xl font-semibold mt-6 mb-3">
                          {renderInline(paragraph.replace('### ', ''))}
                        </h3>
                      );
                    }
                    if (paragraph.startsWith('- ')) {
                      return (
                        <li key={index} className="ml-4 mb-2 text-muted-foreground leading-relaxed">
                          {renderInline(paragraph.replace('- ', ''))}
                        </li>
                      );
                    }
                    if (paragraph.startsWith('✅ ')) {
                      return (
                        <p key={index} className="mb-2 flex items-start text-muted-foreground leading-relaxed">
                          <span className="mr-2">✅</span>
                          <span>{renderInline(paragraph.replace('✅ ', ''))}</span>
                        </p>
                      );
                    }
                    if (paragraph.trim()) {
                      return (
                        <p key={index} className="mb-4 text-muted-foreground leading-relaxed">
                          {renderInline(paragraph)}
                        </p>
                      );
                    }
                    return null;
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Related Posts */}
      <section className="py-8 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl font-bold mb-8">Continue Lendo</h2>
            {relatedPosts.length > 0 && (
              <div className="grid gap-4 mb-8 text-left sm:grid-cols-3">
                {relatedPosts.map((related) => (
                  <Link key={related.id} to={`/blog/${related.id}`} className="group">
                    <Card className="h-full hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
                      <CardContent className="p-4">
                        <Badge variant="outline" className="text-xs mb-2">{related.category}</Badge>
                        <h3 className="text-sm font-semibold mb-2 group-hover:text-primary transition-colors line-clamp-3 leading-snug">
                          {related.title}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2">{related.excerpt}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
            <Button asChild size="lg">
              <Link to="/blog">Ver Mais Posts</Link>
            </Button>
          </div>
        </div>
      </section>

      <Dialog open={!!openImage} onOpenChange={(o) => !o && setOpenImage(null)}>
        <DialogContent className="max-w-4xl p-2">
          <DialogTitle className="sr-only">{openImage?.alt}</DialogTitle>
          {openImage && (
            <img src={openImage.src} alt={openImage.alt} className="w-full max-h-[85vh] object-contain rounded" />
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default BlogPost;
