import "./style.css";

import telephone from "../../assets/images/logos/telephone.png";

import dekorasi1 from "../../assets/images/backgrounds/dekorasi_1.png";
import dekorasi2 from "../../assets/images/backgrounds/dekorasi_2.png";

import Navbar from "@/components/navbar";
import Footer from "@/components/footer";

function Contact() {
    return (
        <div className="contact-page">

            <Navbar />

            <img src={dekorasi2} alt="dekorasi kanan atas" className="contact-decoration-right" />
            <img src={dekorasi1} alt="dekorasi kiri bawah" className="contact-decoration-left" />


            <div className="contact-content page-animation">

                <div className="contact-item">
                    <img src={telephone} alt="telephone" className="contact-icon" />
                    <a href="https://wa.me/081315944589" target="_blank" rel="noopener noreferrer">+62 81315944589</a>
                </div>
                
            </div>

            <Footer />
            
        </div>
    );
}

export default Contact;
