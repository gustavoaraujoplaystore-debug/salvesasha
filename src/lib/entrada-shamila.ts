export function agendarEntradaShamila(
  mostrarCampanha: () => void,
  agendar: (callback: () => void, milissegundos: number) => ReturnType<typeof setTimeout> = setTimeout,
) {
  return agendar(mostrarCampanha, 2);
}