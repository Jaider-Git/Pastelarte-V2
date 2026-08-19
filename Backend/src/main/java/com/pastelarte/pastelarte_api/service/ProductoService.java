package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.ProductoPorcionResponseDTO;
import com.pastelarte.pastelarte_api.dto.ProductoRequestDTO;
import com.pastelarte.pastelarte_api.dto.ProductoResponseDTO;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import com.pastelarte.pastelarte_api.entities.Producto;
import com.pastelarte.pastelarte_api.entities.ProductoPorcion;
import com.pastelarte.pastelarte_api.exception.ConflictoNegocioException;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import com.pastelarte.pastelarte_api.repository.DetallePedidoRepository;
import com.pastelarte.pastelarte_api.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductoService {
    private final ProductoRepository productoRepository;
    private final DetallePedidoRepository detallePedidoRepository;
    private final PrecioService precioService;

    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarPublicos() {
        return productoRepository.findByEstado(EstadoProducto.ACTIVO).stream()
                .map(producto -> aResponse(producto, false)).toList();
    }

    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarPublicosPorCategoria(String categoria) {
        return productoRepository.findByCategoriaAndEstado(categoria.trim(), EstadoProducto.ACTIVO).stream()
                .map(producto -> aResponse(producto, false)).toList();
    }

    @Transactional(readOnly = true)
    public ProductoResponseDTO buscarPublico(Integer id) {
        Producto producto = buscarEntidad(id);
        if (producto.getEstado() != EstadoProducto.ACTIVO) {
            throw new RecursoNoEncontradoException("Producto no encontrado.");
        }
        return aResponse(producto, false);
    }

    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarAdministracion() {
        return productoRepository.findAll().stream().map(producto -> aResponse(producto, true)).toList();
    }

    @Transactional
    public ProductoResponseDTO crear(ProductoRequestDTO request) {
        Producto producto = new Producto();
        aplicar(producto, request);
        producto.setEstado(EstadoProducto.ACTIVO);
        return aResponse(productoRepository.save(producto), true);
    }

    @Transactional
    public ProductoResponseDTO actualizar(Integer id, ProductoRequestDTO request) {
        Producto producto = buscarEntidad(id);
        aplicar(producto, request);
        return aResponse(productoRepository.save(producto), true);
    }

    @Transactional
    public ProductoResponseDTO cambiarEstado(Integer id, EstadoProducto estado) {
        Producto producto = buscarEntidad(id);
        producto.setEstado(estado);
        return aResponse(productoRepository.save(producto), true);
    }

    @Transactional
    public void eliminar(Integer id) {
        Producto producto = buscarEntidad(id);
        if (detallePedidoRepository.existsByProducto_IdProducto(id)) {
            throw new ConflictoNegocioException("No se puede eliminar un producto con referencias históricas.");
        }
        productoRepository.delete(producto);
    }

    Producto buscarEntidad(Integer id) {
        return productoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Producto no encontrado."));
    }

    private void aplicar(Producto producto, ProductoRequestDTO request) {
        producto.setNombre(request.nombre().trim());
        producto.setDescripcion(request.descripcion());
        producto.setCategoria(request.categoria().trim());
        producto.setPrecioBase(request.precioBase());
        producto.setImagen(request.imagen());
    }

    private ProductoResponseDTO aResponse(Producto producto, boolean incluirInactivas) {
        List<ProductoPorcionResponseDTO> porciones = producto.getPorciones().stream()
                .filter(porcion -> incluirInactivas || porcion.getEstado() == EstadoProducto.ACTIVO)
                .sorted(Comparator.comparing(ProductoPorcion::getPorciones))
                .map(porcion -> new ProductoPorcionResponseDTO(porcion.getIdProductoPorcion(), porcion.getPorciones(),
                        porcion.getPrecioAdicional(), precioService.calcularPrecioBaseMasPorcion(producto, porcion),
                        porcion.getEstado()))
                .toList();
        return new ProductoResponseDTO(producto.getIdProducto(), producto.getNombre(), producto.getDescripcion(),
                producto.getCategoria(), producto.getPrecioBase(), producto.getImagen(), producto.getEstado(), porciones);
    }
}
