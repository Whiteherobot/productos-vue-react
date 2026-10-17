<script setup>
import { crearRepositorio as crearRepositorioPorDefecto } from "compartido/datos";
import CrudObjetos from "./components/CrudObjetos.vue";

// Las pruebas pasan un repositorio en memoria.
const props = defineProps({ crearRepositorio: { type: Function, default: null } });
const crear = props.crearRepositorio ?? (() => crearRepositorioPorDefecto(import.meta.env));
</script>

<template>
  <CrudObjetos :crear-repositorio="crear" />
</template>
