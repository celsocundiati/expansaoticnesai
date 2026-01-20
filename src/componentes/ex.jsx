
import { useState } from "react";

/* --- Centros TICNES (com identificação nominal) --- */
const centrosTicnes = [
  { nome: "Centro TICNES Maianga", zona: "Luanda", cursos: ["TI", "Administração", "Marketing"] },
  { nome: "Centro TICNES Viana", zona: "Viana", cursos: ["TI", "Engenharia", "Marketing"] },
  { nome: "Centro TICNES Kilamba", zona: "Belas", cursos: ["Administração", "TI"] },
];

/* --- Centro mais próximo (por zona) --- */
const centroMaisAdequado = (municipio, curso) => {
  const candidatos = centrosTicnes.filter(
    c => c.cursos.includes(curso) && c.zona === municipio
  );

  if (candidatos.length > 0) return candidatos[0];

  // fallback: qualquer centro que ofereça o curso
  return centrosTicnes.find(c => c.cursos.includes(curso)) || null;
};

/* --- Geocodificação reversa (OpenStreetMap) --- */
const converterParaLocal = async (lat, lon) => {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`,
    {
      headers: {
        "User-Agent": "TICNES-Expansao/1.0",
      },
    }
  );

  const data = await res.json();

  return {
    bairro:
      data.address.suburb ||
      data.address.neighbourhood ||
      "Desconhecido",
    municipio:
      data.address.city ||
      data.address.town ||
      data.address.county ||
      "Desconhecido",
    provincia: data.address.state || "Desconhecida",
  };
};

export default function Expansao() {
  const [estudantes, setEstudantes] = useState([]);
  const [form, setForm] = useState({
    nome: "",
    curso: "",
    bairro: "",
    municipio: "",
    provincia: "",
    bilhete: "",
  });

  /* --- Geolocalização --- */
  const obterLocalizacao = () => {
    if (!navigator.geolocation) {
      alert("Geolocalização não suportada neste navegador.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const local = await converterParaLocal(latitude, longitude);

        setForm({
          ...form,
          bairro: local.bairro,
          municipio: local.municipio,
          provincia: local.provincia,
        });
      },
      () => alert("Não foi possível obter a localização .")
    );
  };

  /* --- Cadastro --- */
  const cadastrar = () => {
    if (
      !form.nome ||
      !form.curso ||
      !form.bairro ||
      !form.municipio ||
      !form.provincia ||
      !form.bilhete
    ) {
      alert("Preencha todos os campos.");
      return;
    }

    setEstudantes([
      ...estudantes,
      {
        nome: form.nome,
        curso: form.curso,
        localizacao: {
          bairro: form.bairro,
          municipio: form.municipio,
          provincia: form.provincia,
        },
        bilhete: form.bilhete,
      },
    ]);

    setForm({
      nome: "",
      curso: "",
      bairro: "",
      municipio: "",
      provincia: "",
      bilhete: "",
    });
  };

  /* --- Processamento --- */
  const grupos = {};
  estudantes.forEach(e => {
    const key = `${e.curso}-${e.localizacao.municipio}-${e.localizacao.bairro}`;
    if (!grupos[key]) grupos[key] = [];
    grupos[key].push(e);
  });

  const turmas = [];
  const encaminhamentos = [];

  Object.values(grupos).forEach(grupo => {
    if (grupo.length >= 4) {
      turmas.push({
        curso: grupo[0].curso,
        localizacao: grupo[0].localizacao,
        alunos: grupo,
      });
    } else {
      grupo.forEach(e => {
        encaminhamentos.push({
          estudante: e,
          centro: centroMaisAdequado(
            e.localizacao.municipio,
            e.curso
          ),
        });
      });
    }
  });

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-5xl mx-auto space-y-10">
        <h1 className="text-3xl font-bold">
          Sistema Inteligente de Expansão TICNES
        </h1>

        {/* Cadastro */}
        <div className="bg-white rounded-2xl p-6 shadow">
          <h2 className="text-xl font-semibold mb-4">
            Cadastro de Estudante
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <input
              placeholder="Nome"
              value={form.nome}
              onChange={e => setForm({ ...form, nome: e.target.value })}
              className="input"
            />

            <input
              placeholder="Curso"
              value={form.curso}
              onChange={e => setForm({ ...form, curso: e.target.value })}
              className="input"
            />

            <input
              placeholder="Bairro"
              value={form.bairro}
              onChange={e => setForm({ ...form, bairro: e.target.value })}
              className="input"
            />

            <input
              placeholder="Município"
              value={form.municipio}
              onChange={e => setForm({ ...form, municipio: e.target.value })}
              className="input"
            />

            <input
              placeholder="Província"
              value={form.provincia}
              onChange={e => setForm({ ...form, provincia: e.target.value })}
              className="input"
            />

            <button
              type="button"
              onClick={obterLocalizacao}
              className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-xl text-sm"
            >
              📍 Usar minha localização
            </button>

            <input
              placeholder="Bilhete"
              value={form.bilhete}
              onChange={e => setForm({ ...form, bilhete: e.target.value })}
              className="input col-span-2"
            />
          </div>

          <button
            onClick={cadastrar}
            className="mt-4 bg-black text-white px-6 py-2 rounded-xl"
          >
            Cadastrar
          </button>
        </div>

        {/* Turmas */}
        <div className="bg-white rounded-2xl p-6 shadow">
          <h2 className="text-xl font-semibold mb-4">Turmas Criadas</h2>

          {turmas.length === 0 && (
            <p className="text-gray-500">Nenhuma turma criada.</p>
          )}

          {turmas.map((t, i) => (
            <div key={i} className="mb-3">
              <strong>{t.curso}</strong> —{" "}
              {t.localizacao.bairro}, {t.localizacao.municipio}
              <div className="text-sm text-gray-600">
                Alunos: {t.alunos.map(a => a.nome).join(", ")}
              </div>
            </div>
          ))}
        </div>

        {/* Encaminhamentos */}
        <div className="bg-white rounded-2xl p-6 shadow">
          <h2 className="text-xl font-semibold mb-4">
            Encaminhamentos
          </h2>

          {encaminhamentos.map((e, i) => (
            <div key={i} className="text-sm">
              {e.estudante.nome} →{" "}
              <strong>
                {e.centro ? e.centro.nome : "Nenhum centro disponível"}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}



// import { useState } from "react";

// /* --- Dados dos centros TICNES --- */
// const centrosTicnes = [
//   { nome: "Centro 1", coord: [2, 3], cursos: ["TI", "Administração", "Marketing"] },
//   { nome: "Centro 2", coord: [5, 7], cursos: ["TI", "Engenharia", "Marketing"] },
//   { nome: "Centro 3", coord: [1, 8], cursos: ["Administração", "TI"] },
// ];

// /* --- Funções de suporte --- */
// const distancia = (p1, p2) =>
//   Math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2);

// const centroMaisProximo = (local, curso) => {
//   const candidatos = centrosTicnes.filter(c => c.cursos.includes(curso));
//   if (candidatos.length === 0) return null;

//   return candidatos.reduce((maisProximo, atual) =>
//     distancia(local, atual.coord) < distancia(local, maisProximo.coord)
//       ? atual
//       : maisProximo
//   );
// };

// export default function App() {
//   const [estudantes, setEstudantes] = useState([]);
//   const [form, setForm] = useState({
//     nome: "",
//     curso: "",
//     x: "",
//     y: "",
//     bilhete: "",
//   });

//   /* --- Geolocalização --- */
//   const obterLocalizacao = () => {
//     if (!navigator.geolocation) {
//       alert("Geolocalização não suportada neste navegador.");
//       return;
//     }

//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         const { latitude, longitude } = position.coords;
//         setForm({
//           ...form,
//           x: latitude.toFixed(6),
//           y: longitude.toFixed(6),
//         });
//       },
//       () => {
//         alert("Não foi possível obter a localização.");
//       }
//     );
//   };

//   /* --- Cadastro --- */
//   const cadastrar = () => {
//     if (!form.nome || !form.curso || !form.x || !form.y || !form.bilhete) {
//       alert("Preencha todos os campos.");
//       return;
//     }

//     setEstudantes([
//       ...estudantes,
//       {
//         nome: form.nome,
//         curso: form.curso,
//         localizacao: [Number(form.x), Number(form.y)],
//         bilhete: form.bilhete,
//       },
//     ]);

//     setForm({ nome: "", curso: "", x: "", y: "", bilhete: "" });
//   };

//   /* --- Processamento --- */
//   const grupos = {};
//   estudantes.forEach(e => {
//     const key = `${e.curso}-${e.localizacao}`;
//     if (!grupos[key]) grupos[key] = [];
//     grupos[key].push(e);
//   });

//   const turmas = [];
//   const encaminhamentos = [];

//   Object.values(grupos).forEach(grupo => {
//     if (grupo.length >= 4) {
//       turmas.push({
//         curso: grupo[0].curso,
//         local: grupo[0].localizacao,
//         alunos: grupo,
//       });
//     } else {
//       grupo.forEach(e => {
//         encaminhamentos.push({
//           estudante: e,
//           centro: centroMaisProximo(e.localizacao, e.curso),
//         });
//       });
//     }
//   });

//   return (
//     <div className="min-h-screen bg-gray-100 p-8">
//       <div className="max-w-5xl mx-auto space-y-10">
//         <h1 className="text-3xl font-bold">Sistema de Expansão TICNES</h1>

//         {/* Cadastro */}
//         <div className="bg-white rounded-2xl p-6 shadow">
//           <h2 className="text-xl font-semibold mb-4">Cadastro de Estudante</h2>

//           <div className="grid grid-cols-2 gap-4">
//             <input
//               placeholder="Nome"
//               value={form.nome}
//               onChange={e => setForm({ ...form, nome: e.target.value })}
//               className="input"
//             />

//             <input
//               placeholder="Curso"
//               value={form.curso}
//               onChange={e => setForm({ ...form, curso: e.target.value })}
//               className="input"
//             />

//             <input
//               placeholder="Localização X (Latitude)"
//               value={form.x}
//               onChange={e => setForm({ ...form, x: e.target.value })}
//               className="input"
//             />

//             <input
//               placeholder="Localização Y (Longitude)"
//               value={form.y}
//               onChange={e => setForm({ ...form, y: e.target.value })}
//               className="input"
//             />

//             <button
//               type="button"
//               onClick={obterLocalizacao}
//               className="col-span-2 bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-xl text-sm"
//             >
//               📍 Usar minha localização
//             </button>

//             <input
//               placeholder="Bilhete"
//               value={form.bilhete}
//               onChange={e => setForm({ ...form, bilhete: e.target.value })}
//               className="input col-span-2"
//             />
//           </div>

//           <button
//             onClick={cadastrar}
//             className="mt-4 bg-black text-white px-6 py-2 rounded-xl"
//           >
//             Cadastrar
//           </button>
//         </div>

//         {/* Turmas */}
//         <div className="bg-white rounded-2xl p-6 shadow">
//           <h2 className="text-xl font-semibold mb-4">Turmas Criadas</h2>

//           {turmas.length === 0 && (
//             <p className="text-gray-500">Nenhuma turma criada.</p>
//           )}

//           {turmas.map((t, i) => (
//             <div key={i} className="mb-3">
//               <strong>{t.curso}</strong> — Local {t.local.join(", ")}
//               <div className="text-sm text-gray-600">
//                 Alunos: {t.alunos.map(a => a.nome).join(", ")}
//               </div>
//             </div>
//           ))}
//         </div>

//         {/* Encaminhamentos */}
//         <div className="bg-white rounded-2xl p-6 shadow">
//           <h2 className="text-xl font-semibold mb-4">Encaminhamentos</h2>

//           {encaminhamentos.length === 0 && (
//             <p className="text-gray-500">Nenhum encaminhamento.</p>
//           )}

//           {encaminhamentos.map((e, i) => (
//             <div key={i} className="text-sm">
//               {e.estudante.nome} →{" "}
//               <strong>
//                 {e.centro ? e.centro.nome : "Nenhum centro disponível"}
//               </strong>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }



// import { useState } from "react";

// /* --- Dados dos centros TICNES --- */
// const centrosTicnes = [
//   { nome: "Centro 1", coord: [2, 3], cursos: ["TI", "Administração", "Marketing"] },
//   { nome: "Centro 2", coord: [5, 7], cursos: ["TI", "Engenharia", "Marketing"] },
//   { nome: "Centro 3", coord: [1, 8], cursos: ["Administração", "TI"] },
// ];

// /* --- Funções de suporte --- */
// const distancia = (p1, p2) =>
//   Math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2);

// const centroMaisProximo = (local, curso) => {
//   const candidatos = centrosTicnes.filter(c => c.cursos.includes(curso));
//   if (candidatos.length === 0) return null;

//   return candidatos.reduce((maisProximo, atual) =>
//     distancia(local, atual.coord) < distancia(local, maisProximo.coord)
//       ? atual
//       : maisProximo
//   );
// };

// export default function Expansao() {
//   const [estudantes, setEstudantes] = useState([]);
//   const [form, setForm] = useState({
//     nome: "",
//     curso: "",
//     x: "",
//     y: "",
//     bilhete: "",
//   });

//   const cadastrar = () => {
//     if (!form.nome || !form.curso || !form.x || !form.y || !form.bilhete) {
//       alert("Preencha todos os campos.");
//       return;
//     }

//     setEstudantes([
//       ...estudantes,
//       {
//         nome: form.nome,
//         curso: form.curso,
//         localizacao: [Number(form.x), Number(form.y)],
//         bilhete: form.bilhete,
//       },
//     ]);

//     setForm({ nome: "", curso: "", x: "", y: "", bilhete: "" });
//   };

//   /* --- Processamento --- */
//   const grupos = {};
//   estudantes.forEach(e => {
//     const key = `${e.curso}-${e.localizacao}`;
//     if (!grupos[key]) grupos[key] = [];
//     grupos[key].push(e);
//   });

//   const turmas = [];
//   const encaminhamentos = [];

//   Object.values(grupos).forEach(grupo => {
//     if (grupo.length >= 4) {
//       turmas.push({
//         curso: grupo[0].curso,
//         local: grupo[0].localizacao,
//         alunos: grupo,
//       });
//     } else {
//       grupo.forEach(e => {
//         encaminhamentos.push({
//           estudante: e,
//           centro: centroMaisProximo(e.localizacao, e.curso),
//         });
//       });
//     }
//   });

//   return (
//     <div className="min-h-screen bg-gray-100 p-8">
//       <div className="max-w-5xl mx-auto space-y-10">
//         <h1 className="text-3xl font-bold">Sistema de Expansão TICNES</h1>

//         {/* Cadastro */}
//         <div className="bg-white rounded-2xl p-6 shadow">
//           <h2 className="text-xl font-semibold mb-4">Cadastro de Estudante</h2>
//           <div className="grid grid-cols-2 gap-4">
//             <input placeholder="Nome" value={form.nome}
//               onChange={e => setForm({ ...form, nome: e.target.value })}
//               className="input" />
//             <input placeholder="Curso" value={form.curso}
//               onChange={e => setForm({ ...form, curso: e.target.value })}
//               className="input" />
//             <input placeholder="Localização X" value={form.x}
//               onChange={e => setForm({ ...form, x: e.target.value })}
//               className="input" />
//             <input placeholder="Localização Y" value={form.y}
//               onChange={e => setForm({ ...form, y: e.target.value })}
//               className="input" />
//             <input placeholder="Bilhete" value={form.bilhete}
//               onChange={e => setForm({ ...form, bilhete: e.target.value })}
//               className="input col-span-2" />
//           </div>
//           <button
//             onClick={cadastrar}
//             className="mt-4 bg-black text-white px-6 py-2 rounded-xl">
//             Cadastrar
//           </button>
//         </div>

//         {/* Turmas */}
//         <div className="bg-white rounded-2xl p-6 shadow">
//           <h2 className="text-xl font-semibold mb-4">Turmas Criadas</h2>
//           {turmas.length === 0 && <p className="text-gray-500">Nenhuma turma criada.</p>}
//           {turmas.map((t, i) => (
//             <div key={i} className="mb-3">
//               <strong>{t.curso}</strong> — Local {t.local.join(", ")}  
//               <div className="text-sm text-gray-600">
//                 Alunos: {t.alunos.map(a => a.nome).join(", ")}
//               </div>
//             </div>
//           ))}
//         </div>

//         {/* Encaminhamentos */}
//         <div className="bg-white rounded-2xl p-6 shadow">
//           <h2 className="text-xl font-semibold mb-4">Encaminhamentos</h2>
//           {encaminhamentos.map((e, i) => (
//             <div key={i} className="text-sm">
//               {e.estudante.nome} →{" "}
//               <strong>{e.centro ? e.centro.nome : "Nenhum centro disponível"}</strong>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }