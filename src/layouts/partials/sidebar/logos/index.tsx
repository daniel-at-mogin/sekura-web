import { Link } from "react-router";

const FullLogo = () => {
  return (
    <Link
      to={"/admin/home"}
      className="max-w-[40px] block lg:max-w-[120px] overflow-hidden"
    >
      <span className="font-bold text-lg">Sekura</span>
      
    </Link>
  );
};

export default FullLogo;
