import { Layout } from './components/Layout';
import { EqBars, Toast } from './components/ui';
import { useRoute } from './lib/router';
import { useApp } from './store/AppStore';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import Services from './pages/Services';
import ServiceDetail from './pages/ServiceDetail';
import Repertoire from './pages/Repertoire';
import SongView from './pages/SongView';
import SongEditor from './pages/SongEditor';
import Presentation from './pages/Presentation';
import Team from './pages/Team';
import Course from './pages/Course';
import Profile from './pages/Profile';

function Page({ route }: { route: string[] }) {
  const [p0, p1, p2] = route;
  switch (p0) {
    case undefined:
    case 'inicio':
      return <Home />;
    case 'servicios':
      return <Services tab={p1} />;
    case 'servicio':
      return <ServiceDetail occKey={p1} />;
    case 'repertorio':
      return <Repertoire />;
    case 'cancion':
      if (p1 === 'nueva') return <SongEditor />;
      if (p2 === 'editar') return <SongEditor songId={p1} />;
      return <SongView songId={p1} />;
    case 'equipo':
      return <Team />;
    case 'curso':
      return <Course />;
    case 'opciones':
      return <Profile />;
    default:
      return <Home />;
  }
}

export default function App() {
  const { ready, me, toast } = useApp();
  const route = useRoute();

  if (!ready)
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ink">
        <EqBars height={36} />
      </div>
    );

  let content;
  if (!me || route[0] === 'bienvenida') content = <Onboarding editing={!!me} />;
  else if (route[0] === 'presentar') content = <Presentation kind={route[1] === 'cancion' ? 'song' : 'occurrence'} id={route[1] === 'cancion' ? route[2] : route[1]} />;
  else
    content = (
      <Layout route={route}>
        <Page route={route} />
      </Layout>
    );

  return (
    <>
      {content}
      <Toast message={toast} />
    </>
  );
}
