import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/page-header'
import { ArrowLeft, ExternalLink } from 'lucide-react'

const PRESENTATION_URL = 'https://christ-mayala.netlify.app'

export default function PresentationPage() {
  const navigate = useNavigate()

  return (
    <div className="flex flex-col h-full">
      <SectionHeader
        title="Présentation"
        description="Christ Gottlieb MAYALA — parcours, compétences et projets."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/profile')}>
              <ArrowLeft className="size-4" />
              Retour au profil
            </Button>
            <Button size="sm" onClick={() => window.open(PRESENTATION_URL, '_blank', 'noopener,noreferrer')}>
              <ExternalLink className="size-4" />
              Ouvrir dans un onglet
            </Button>
          </div>
        }
      />

      <div className="flex-1 rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <iframe
          src={PRESENTATION_URL}
          title="Présentation de Christ Gottlieb MAYALA"
          className="w-full h-[78vh] border-0"
          loading="lazy"
        />
      </div>
    </div>
  )
}
