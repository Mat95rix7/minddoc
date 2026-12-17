      export function Footer({ className = "py-8" }: { className?: string }) {
         return (
           <footer className={`border-t border-ink/10 px-6 text-center text-sm text-mute ${className}`}>
            © 2027 Mind<span className="text-brand font-bold">Doc</span>. Tous droits réservés.
           </footer>
         );
      }