import { EditorSurfaceProvider } from '../_context';
import VideoWorkspace from './_parts/VideoWorkspace';
import type { EditorSurfaceProps } from './index.type';

export default function VideoEditor(props: EditorSurfaceProps) {
  return (
    <EditorSurfaceProvider {...props} kind="video">
      <VideoWorkspace />
    </EditorSurfaceProvider>
  );
}
