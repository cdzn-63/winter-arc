// Projet Supabase de Winter Arc. La clé « anon » est publique par nature : la sécurité vient des règles de la base (chacun ne voit que ses données).
window.WA_CONFIG = {
  url: 'https://dscwpegjkbeaxodehxaq.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRzY3dwZWdqa2JlYXhvZGVoeGFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4ODM5OTEsImV4cCI6MjExMzQ1OTk5MX0.S1SoCRHTu1WoA_R7ovbIRf3ejPLEEZtbEkc4aCJEj-8',
  // Moyens de connexion en plus de l'email : à activer ici UNE FOIS configurés dans Supabase (Authentication > Providers).
  providers: { google: false, apple: false, phone: false },
};
