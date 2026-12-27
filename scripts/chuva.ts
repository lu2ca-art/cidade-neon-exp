import { disponiveis, ofertas13 } from "../app/linha/disco/portas"
import { missaoLiberada, episodiosAbertos } from "../app/linha/disco/episodios"
const h: any = { fase: "carreira", holo: true, feitas13: ["dbee", "oficina", "notti", "quadra", "mubarak", "tony", "drew", "tuneis", "ella", "nizzy"], perseguicao: { fase: "feita", veiculo: "opala" }, metro: { fase: "feita", escapou: true } }
console.log("abertos", episodiosAbertos(h).map((e) => e.id), "lu2ca liberada", missaoLiberada(h, "lu2ca"), "disponiveis", disponiveis(h))
