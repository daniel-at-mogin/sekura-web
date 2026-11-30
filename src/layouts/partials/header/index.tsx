import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { Separator } from "@base-ui/react";
import { cn } from "cn";
import { PanelLeft } from "lucide-react";
import LightDark from "../light-dark";
import { useAuth } from "@/contexts/AuthContext";

const Header = () => {
  const { toggleSidebar } = useSidebar();
  const { user } = useAuth();

  return (
    <>
      <header
        className={cn(`sticky top-0 z-2 bg-background border-b border-border`)}
      >
        <nav>
          <div className="mx-auto flex flex-wrap items-center justify-between p-2">
            <div className="flex gap-2 items-center">
              <div className="block lg:hidden">{/* <FullLogo /> */}</div>

              <Button
                variant="ghost"
                size="icon"
                className="p-2 hover:bg-primary/5 rounded-full transition cursor-pointer"
                onClick={toggleSidebar}
              >
                <PanelLeft size={21} />
              </Button>

              {/* <Separator
                orientation="vertical"
                className="w-px h-5 mx-2 bg-border self-center max-lg:hidden"
              /> */}

              <Separator
                orientation="vertical"
                className="h-4 mr-4 w-px  ml-2   bg-border self-center max-lg:hidden"
              />

              <div className="sm:block hidden">{/* <Search /> */}</div>
            </div>

            <div className="flex sm:gap-1 gap-0 items-center">
              {/* Theme Toggle */}
              <LightDark />

              {/* Signed-in admin (logout lives in the sidebar) */}
              {user?.email && (
                <span className="ml-2 hidden text-sm text-muted-foreground sm:inline">
                  {user.email}
                </span>
              )}

              {/* Notifications Dropdown */}
              {/* <Notifications className="sm:block hidden" /> */}

              {/* Profile Dropdown */}
              {/* <Profile /> */}
            </div>
          </div>
        </nav>
      </header>
    </>
  );
};

export default Header;
