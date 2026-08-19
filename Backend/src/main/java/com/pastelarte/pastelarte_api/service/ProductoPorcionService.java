package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.ProductoPorcionRequestDTO;
import com.pastelarte.pastelarte_api.dto.ProductoPorcionResponseDTO;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import com.pastelarte.pastelarte_api.entities.Producto;
import com.pastelarte.pastelarte_api.entities.ProductoPorcion;
import com.pastelarte.pastelarte_api.exception.ConflictoNegocioException;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import com.pastelarte.pastelarte_api.repository.ProductoPorcionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProductoPorcionService {
    private final ProductoPorcionRepository productoPorcionRepository;
    private final ProductoService productoService;
    private final PrecioService precioService;

    @Transactional
    public ProductoPorcionResponseDTO crear(Integer idProducto, ProductoPorcionRequestDTO request) {
        Producto producto = productoService.buscarEntidad(idProducto);
        if (productoPorcionRepository.existsByProducto_IdProductoAndPorciones(idProducto, request.porciones())) {
            throw new ConflictoNegocioException("Ya existe una porción con esa cantidad para el producto.");
        }
        ProductoPorcion porcion = new ProductoPorcion();
        porcion.setProducto(producto);
        aplicar(porcion, request);
        return aResponse(productoPorcionRepository.save(porcion));
    }

    @Transactional
    public ProductoPorcionResponseDTO actualizar(Integer idProducto, Integer idPorcion, ProductoPorcionRequestDTO request) {
        ProductoPorcion porcion = buscarDelProducto(idProducto, idPorcion);
        if (productoPorcionRepository.existsByProducto_IdProductoAndPorcionesAndIdProductoPorcionNot(
                idProducto, request.porciones(), idPorcion)) {
            throw new ConflictoNegocioException("Ya existe una porción con esa cantidad para el producto.");
        }
        aplicar(porcion, request);
        return aResponse(productoPorcionRepository.save(porcion));
    }

    @Transactional
    public ProductoPorcionResponseDTO cambiarEstado(Integer idProducto, Integer idPorcion, EstadoProducto estado) {
        ProductoPorcion porcion = buscarDelProducto(idProducto, idPorcion);
        porcion.setEstado(estado);
        return aResponse(productoPorcionRepository.save(porcion));
    }

    @Transactional
    public void eliminar(Integer idProducto, Integer idPorcion) {
        productoPorcionRepository.delete(buscarDelProducto(idProducto, idPorcion));
    }

    @Transactional(readOnly = true)
    public ProductoPorcion buscarDelProducto(Integer idProducto, Integer idPorcion) {
        ProductoPorcion porcion = productoPorcionRepository.findById(idPorcion)
                .orElseThrow(() -> new RecursoNoEncontradoException("Porción no encontrada."));
        if (!porcion.getProducto().getIdProducto().equals(idProducto)) {
            throw new RecursoNoEncontradoException("La porción no pertenece al producto indicado.");
        }
        return porcion;
    }

    private void aplicar(ProductoPorcion porcion, ProductoPorcionRequestDTO request) {
        porcion.setPorciones(request.porciones());
        porcion.setPrecioAdicional(request.precioAdicional());
        porcion.setEstado(request.estado() == null ? EstadoProducto.ACTIVO : request.estado());
    }

    private ProductoPorcionResponseDTO aResponse(ProductoPorcion porcion) {
        return new ProductoPorcionResponseDTO(porcion.getIdProductoPorcion(), porcion.getPorciones(),
                porcion.getPrecioAdicional(), precioService.calcularPrecioBaseMasPorcion(porcion.getProducto(), porcion),
                porcion.getEstado());
    }
}
