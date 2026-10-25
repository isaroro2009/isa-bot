import { describe, it, expect } from 'vitest';
import { validateRegistration } from './auth-rules';
const valid = {name:'Isabella', password:'Mi frase secreta 2026', confirmation:'Mi frase secreta 2026', accepted:true};
describe('registro seguro',()=>{
 it('exige aceptar privacidad y términos al registrarse',()=>expect(()=>validateRegistration({...valid,accepted:false})).toThrow());
 it('permite elegir una frase clave en lugar de una llave ISA',()=>expect(()=>validateRegistration(valid)).not.toThrow());
 it('rechaza confirmaciones distintas',()=>expect(()=>validateRegistration({...valid,confirmation:'otra palabra secreta'})).toThrow());
 it('rechaza frases menores a 12 caracteres',()=>expect(()=>validateRegistration({...valid,password:'corta',confirmation:'corta'})).toThrow());
});
