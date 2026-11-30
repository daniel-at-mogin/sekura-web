import "./style.css";

import logoSekura from "../../assets/images/logos/logo1.png";
import dekorasi1 from "../../assets/images/backgrounds/dekorasi_1.png";
import dekorasi2 from "../../assets/images/backgrounds/dekorasi_2.png";

import Navbar from "@/components/navbar";
import Footer from "@/components/footer";


function Home() {

  return (
    <div className="home-page">

      <Navbar />

      <img src= {dekorasi2} alt="dekorasi kanan atas" className="home-decoration-right" />
      <img src= {dekorasi1} alt="dekorasi kiri bawah" className="home-decoration-left" />
      

      <div className="home-logo page-animation">
        <img
          src={logoSekura}
          alt="Logo Sekura"
        />
      </div>


      <div className="home-content page-animation">
        <h1>SEKURA COMMODITIES</h1>
        <p>
          by <a href="https://mogin.net/" target="_blank" rel="noreferrer"><strong>MOGIN GROUP</strong></a>
        </p>
        <p>Denpasar, Bali</p>

      </div>

      <Footer />

    </div>
  );
}

export default Home;