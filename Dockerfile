FROM maven:3.9-eclipse-temurin-21

WORKDIR /src

# Copio il progetto dentro l'immagine
COPY . /src

# Compilo e creo il pacchetto (senza test, che hanno bisogno del database)
RUN mvn package -DskipTests

# Entro nella cartella dell'app compilata e la avvio
WORKDIR /src/target/quarkus-app

CMD ["java", "-jar", "quarkus-run.jar"]