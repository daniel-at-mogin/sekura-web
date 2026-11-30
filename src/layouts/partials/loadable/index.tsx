import { FullScreenLoader } from "@/components/full-screen-loader";
import { Suspense, type ComponentType, type FC } from "react";

// ===========================|| LOADABLE - LAZY LOADING ||=========================== //

const Loadable =
  <P extends object>(Component: ComponentType<P>): FC<P> =>
  (props: P) => (
    <Suspense fallback={<FullScreenLoader />}>
      <Component {...props} />
    </Suspense>
  );

export default Loadable;
