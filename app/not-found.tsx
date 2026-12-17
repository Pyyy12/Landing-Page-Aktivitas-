import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Header, Footer } from "../components/site-chrome";

export default function NotFound() {
  return <><Header /><main className="shell detail"><h1>Halaman tidak ditemukan</h1>
    <Link className="back-link" href="/"><ArrowLeft size={17} /> Kembali ke beranda</Link></main><Footer /></>;
}
