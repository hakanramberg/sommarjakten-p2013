# P13-test: spelarval från tränarportalen

Den här grenen ska inte publiceras tillsammans med skarpa spelaruppgifter. Börja med en separat D1 och ett kalkylark med fiktiva pass. Standardportalen fortsätter använda Cloudflare Access. Den namngivna servicebindningen SommarjaktenRoster lämnar bara ut valda publika visningsnamn och spelar-ID för P13; den privata databasens ordinarie HTTP-rutter förblir skyddade.

1. Kör portalen i en separat testmiljö och välj publika visningsnamn där. Tomt fält innebär att spelaren inte är valbar.
2. Sätt upp en separat publik, skrivskyddad Worker med worker/sommarjakten-public.mjs. Bind PORTAL_ROSTER till testportalens namngivna SommarjaktenRoster. Håll testdatabasen fri från riktiga spelaruppgifter.
3. I Sommarjaktens testgren: sätt p13-roster-url till testflödets /p13/participants. Kontrollera att ny deltagare syns, avvald försvinner, bortfall blockerar registrering och historiska poäng är kvar. Kör första testet med riktiga webbläsarkontroller utan att spara till en befintlig skarp Google Sheet.
4. Innan produktion: testa ett separat kalkylark och uppdatera poängskriptet så att ID lagras och används även när visningsnamn byts. Nuvarande kalkylark grupperar på namn. Behåll källdata, kontrollsumma och tidigare deltagares historik; lagra inte privata namn eller data i Git. Kontrollera publiceringsurvalet före aktivering.
